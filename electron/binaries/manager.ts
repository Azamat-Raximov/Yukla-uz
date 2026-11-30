import { app } from 'electron';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import AdmZip from 'adm-zip';
import type {
  BinaryCheckResult,
  BinaryProgressEvent,
  BinaryStatusItem,
  InternalBinaryId,
  VisibleBinaryId,
} from '../shared/types';
import { getSystemSearchDirs, locateExecutable, type LocatedBinary } from './locator';
import {
  BINARY_SPECS,
  getDownloadableSpecs,
  getVisibleBinarySpecs,
  type BinaryDownloadSpec,
} from './manifest';

const execFileAsync = promisify(execFile);

const CORE_REQUIRED_IDS: InternalBinaryId[] = ['yt-dlp', 'ffmpeg', 'ffprobe', 'deno'];

let backgroundSilentStarted = false;

export function getBinDir(): string {
  const localAppData = process.env.LOCALAPPDATA || app.getPath('userData');
  return path.join(localAppData, 'YuklaUz', 'bin');
}

export function getManagedBinaryPath(id: InternalBinaryId): string {
  const spec = BINARY_SPECS.find((b) => b.id === id);
  if (!spec) throw new Error(`Unknown binary: ${id}`);
  return path.join(getBinDir(), spec.executableName);
}

export function locateBinary(id: InternalBinaryId): LocatedBinary | null {
  const spec = BINARY_SPECS.find((b) => b.id === id);
  if (!spec) return null;
  return locateExecutable(spec.executableName, getBinDir(), getSystemSearchDirs());
}

export function resolveBinaryPath(id: InternalBinaryId): string {
  return locateBinary(id)?.path ?? getManagedBinaryPath(id);
}

export function resolveFfmpegDir(): string {
  const located = locateBinary('ffmpeg');
  if (!located) return getBinDir();
  try {
    return path.dirname(fs.realpathSync(located.path));
  } catch {
    return path.dirname(located.path);
  }
}

export function getExecutionEnvPath(): string {
  const dirs = new Set<string>([getBinDir()]);
  for (const spec of BINARY_SPECS) {
    const loc = locateBinary(spec.id);
    if (loc) {
      dirs.add(path.dirname(loc.path));
    }
  }
  const prefix = Array.from(dirs).join(';');
  return process.env.PATH ? `${prefix};${process.env.PATH}` : prefix;
}

async function getBinaryVersion(id: VisibleBinaryId, binPath: string): Promise<string | null> {
  if (!fs.existsSync(binPath)) return null;

  try {
    const args = id === 'ffmpeg' ? ['-version'] : ['--version'];
    const { stdout } = await execFileAsync(binPath, args, {
      timeout: 8000,
      windowsHide: true,
    });
    const firstLine = stdout.split(/\r?\n/)[0]?.trim() ?? '';
    if (id === 'ffmpeg') {
      const m = firstLine.match(/ffmpeg version\s+([^\s]+)/i);
      return m ? m[1] : firstLine.slice(0, 32);
    }
    if (id === 'deno') {
      const m = firstLine.match(/deno\s+([^\s]+)/i);
      return m ? m[1] : firstLine.slice(0, 32);
    }
    return firstLine.slice(0, 32) || null;
  } catch {
    return null;
  }
}

export async function checkBinaries(): Promise<BinaryCheckResult> {
  const visibleSpecs = getVisibleBinarySpecs();
  const visible: BinaryStatusItem[] = await Promise.all(
    visibleSpecs.map(async (spec) => {
      const located = locateBinary(spec.id);
      const installed = located !== null;
      const version = located ? await getBinaryVersion(spec.id, located.path) : null;
      return {
        id: spec.id,
        displayName: spec.displayName,
        reasonUz: spec.reasonUz,
        installed,
        source: located ? located.source : 'missing',
        resolvedPath: located ? located.path : null,
        version,
      };
    }),
  );

  // Seamless check: if all core binaries (yt-dlp, ffmpeg, ffprobe, deno) already exist
  // anywhere on the user's laptop, skip the setup download screen completely!
  const allInstalled = CORE_REQUIRED_IDS.every((id) => locateBinary(id) !== null);

  // If core tools are already on the laptop but optional silent AtomicParsley is missing,
  // silently fetch it in the background without blocking or showing the setup screen.
  if (allInstalled && !locateBinary('AtomicParsley') && !backgroundSilentStarted) {
    backgroundSilentStarted = true;
    void ensureSilentExtrasInBackground();
  }

  return { allInstalled, visible };
}

async function ensureSilentExtrasInBackground(): Promise<void> {
  const binDir = getBinDir();
  fs.mkdirSync(binDir, { recursive: true });
  const silentSpecs = getDownloadableSpecs().filter((s) => !s.visible);
  for (const spec of silentSpecs) {
    if (locateBinary(spec.id)) continue;
    try {
      await installSingleSpec(spec, binDir, () => {});
    } catch (err) {
      console.warn(`Silent background install for ${spec.id} skipped:`, err);
    }
  }
}

async function downloadToFile(
  url: string,
  destPath: string,
  onChunk?: (received: number, total: number) => void,
): Promise<void> {
  const response = await fetch(url, {
    redirect: 'follow',
    headers: { 'User-Agent': 'YuklaUz/1.0' },
  });

  if (!response.ok || !response.body) {
    throw new Error(`HTTP ${response.status} while downloading ${url}`);
  }

  const total = Number(response.headers.get('content-length') || 0);
  const reader = response.body.getReader();
  const tempPath = `${destPath}.part`;
  const writer = fs.createWriteStream(tempPath);

  let received = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        received += value.byteLength;
        writer.write(Buffer.from(value));
        onChunk?.(received, total);
      }
    }
    await new Promise<void>((resolve, reject) => {
      writer.end(() => resolve());
      writer.on('error', reject);
    });
    fs.renameSync(tempPath, destPath);
  } catch (err) {
    writer.destroy();
    if (fs.existsSync(tempPath)) {
      fs.rmSync(tempPath, { force: true });
    }
    throw err;
  }
}

function extractZipSpec(zipPath: string, spec: BinaryDownloadSpec, binDir: string): void {
  const zip = new AdmZip(zipPath);
  const entries = zip.getEntries();

  for (const target of spec.zipEntries ?? []) {
    const normalizedSuffix = target.matchSuffix.toLowerCase();
    const match = entries.find((entry) => {
      if (entry.isDirectory) return false;
      const entryName = entry.entryName.replace(/\\/g, '/').toLowerCase();
      return entryName === normalizedSuffix || entryName.endsWith(normalizedSuffix);
    });

    if (!match) {
      throw new Error(`Arxiv ichida ${target.targetName} topilmadi`);
    }

    const outPath = path.join(binDir, target.targetName);
    const data = match.getData();
    fs.writeFileSync(outPath, data);
  }
}

function isSpecSatisfiedOnSystem(spec: BinaryDownloadSpec): boolean {
  if (spec.id === 'ffmpeg') {
    return locateBinary('ffmpeg') !== null && locateBinary('ffprobe') !== null;
  }
  return locateBinary(spec.id) !== null;
}

async function installSingleSpec(
  spec: BinaryDownloadSpec,
  binDir: string,
  emitVisible: (ev: BinaryProgressEvent) => void,
): Promise<void> {
  const isVisible = spec.visible;
  const visibleId = spec.id as VisibleBinaryId;

  const emit = (ev: Omit<BinaryProgressEvent, 'id'>) => {
    if (isVisible) {
      emitVisible({ id: visibleId, ...ev });
    }
  };

  // Skip if already found on the user's laptop (managed OR system-wide)
  if (isSpecSatisfiedOnSystem(spec)) {
    emit({ stage: 'done', percent: 100, receivedBytes: 0, totalBytes: 0 });
    return;
  }

  emit({ stage: 'downloading', percent: 0, receivedBytes: 0, totalBytes: 0 });

  const tempDownloadPath = path.join(
    binDir,
    spec.archiveType === 'zip' ? `${spec.id}.zip` : spec.executableName,
  );

  let lastEmitAt = 0;
  await downloadToFile(spec.url, tempDownloadPath, (received, total) => {
    const now = Date.now();
    if (now - lastEmitAt < 80 && received !== total) return;
    lastEmitAt = now;
    const percent =
      total > 0
        ? Math.min(
            spec.archiveType === 'zip' ? 92 : 99,
            Math.round((received / total) * (spec.archiveType === 'zip' ? 92 : 99)),
          )
        : 0;
    emit({
      stage: 'downloading',
      percent,
      receivedBytes: received,
      totalBytes: total,
    });
  });

  if (spec.archiveType === 'zip') {
    emit({ stage: 'extracting', percent: 95, receivedBytes: 0, totalBytes: 0 });
    try {
      extractZipSpec(tempDownloadPath, spec, binDir);
    } finally {
      if (fs.existsSync(tempDownloadPath)) {
        fs.rmSync(tempDownloadPath, { force: true });
      }
    }
  }

  emit({ stage: 'done', percent: 100, receivedBytes: 0, totalBytes: 0 });
}

export async function installAllBinaries(
  emitVisible: (ev: BinaryProgressEvent) => void,
): Promise<{ ok: boolean; errorUz?: string }> {
  const binDir = getBinDir();
  fs.mkdirSync(binDir, { recursive: true });

  const specs = getDownloadableSpecs();
  const visibleSpecs = specs.filter((s) => s.visible);
  const silentSpecs = specs.filter((s) => !s.visible);

  // Start silent downloads (e.g., AtomicParsley) in background while visible downloads run
  const silentPromise = Promise.allSettled(
    silentSpecs.map((spec) => installSingleSpec(spec, binDir, emitVisible)),
  );

  for (const spec of visibleSpecs) {
    try {
      await installSingleSpec(spec, binDir, emitVisible);
    } catch (err) {
      const msg =
        "Komponentni yuklab olishda xatolik yuz berdi. Internet aloqasini tekshirib, qayta urinib ko'ring.";
      emitVisible({
        id: spec.id as VisibleBinaryId,
        stage: 'error',
        percent: 0,
        receivedBytes: 0,
        totalBytes: 0,
        errorUz: msg,
      });
      console.error(`Failed installing ${spec.id}:`, err);
      return { ok: false, errorUz: msg };
    }
  }

  // Wait for background silent tools to finish (non-blocking if optional AtomicParsley fails once)
  const silentResults = await silentPromise;
  for (const res of silentResults) {
    if (res.status === 'rejected') {
      console.warn('Silent binary download failed:', res.reason);
    }
  }

  return { ok: true };
}

export async function updateYtDlp(): Promise<{ ok: boolean; version?: string; messageUz: string }> {
  const binDir = getBinDir();
  fs.mkdirSync(binDir, { recursive: true });
  const spec = BINARY_SPECS.find((b) => b.id === 'yt-dlp')!;
  const destPath = path.join(binDir, spec.executableName);

  try {
    await downloadToFile(spec.url, destPath);
    const version = (await getBinaryVersion('yt-dlp', destPath)) ?? undefined;
    return {
      ok: true,
      version,
      messageUz: version
        ? `yt-dlp muvaffaqiyatli yangilandi (${version}).`
        : 'yt-dlp muvaffaqiyatli yangilandi.',
    };
  } catch (err) {
    console.error('Failed updating yt-dlp:', err);
    return {
      ok: false,
      messageUz: "yt-dlp ni yangilab bo'lmadi. Internet aloqasini tekshiring.",
    };
  }
}
