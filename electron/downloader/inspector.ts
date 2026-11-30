import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { InspectResult, PlaylistEntry, PlaylistInfo, VideoInfo } from '../shared/types';
import { getExecutionEnvPath, resolveBinaryPath } from '../binaries/manager';
import { extractSubtitleMetadata, isLikelyPlaylistUrl } from './argsBuilder';
import { mapErrorToUzbek } from './errorMapper';

const execFileAsync = promisify(execFile);

interface RawYtDlpEntry {
  id?: string;
  url?: string;
  webpage_url?: string;
  title?: string;
  channel?: string;
  uploader?: string;
  duration?: number;
  thumbnail?: string;
  thumbnails?: Array<{ url?: string }>;
}

interface RawYtDlpJson extends RawYtDlpEntry {
  _type?: string;
  entries?: RawYtDlpEntry[];
  formats?: Array<{ height?: number; vcodec?: string }>;
  subtitles?: Record<string, unknown>;
  automatic_captions?: Record<string, unknown>;
  language?: string;
  playlist_title?: string;
}

function pickThumbnail(entry: RawYtDlpEntry): string | null {
  if (entry.thumbnail) return entry.thumbnail;
  if (entry.thumbnails && entry.thumbnails.length > 0) {
    return entry.thumbnails[entry.thumbnails.length - 1]?.url ?? null;
  }
  if (entry.id && /^[a-zA-Z0-9_-]{11}$/.test(entry.id)) {
    return `https://i.ytimg.com/vi/${entry.id}/hqdefault.jpg`;
  }
  return null;
}

function buildEntryUrl(entry: RawYtDlpEntry, fallbackUrl: string): string {
  if (entry.webpage_url && entry.webpage_url.startsWith('http')) {
    return entry.webpage_url;
  }
  if (entry.url && entry.url.startsWith('http')) {
    return entry.url;
  }
  if (entry.id && /^[a-zA-Z0-9_-]{11}$/.test(entry.id)) {
    return `https://www.youtube.com/watch?v=${entry.id}`;
  }
  return fallbackUrl;
}

export async function inspectSubtitleTracks(url: string): Promise<{
  manualSubLangs: string[];
  autoOrigSubLang: string | null;
  autoOrigSubLangs: string[];
} | null> {
  try {
    const ytDlpPath = resolveBinaryPath('yt-dlp');
    const denoPath = resolveBinaryPath('deno');
    const { stdout } = await execFileAsync(
      ytDlpPath,
      [
        '--dump-single-json',
        '--no-warnings',
        '--no-playlist',
        '--skip-download',
        '--js-runtimes',
        `deno:${denoPath}`,
        url,
      ],
      {
        timeout: 25000,
        maxBuffer: 20 * 1024 * 1024,
        windowsHide: true,
        env: {
          ...process.env,
          PATH: getExecutionEnvPath(),
        },
      },
    );
    const trimmed = stdout.trim();
    const jsonLine = trimmed.split(/\r?\n/).find((l) => l.trim().startsWith('{')) ?? trimmed;
    const data = JSON.parse(jsonLine) as RawYtDlpJson;
    return extractSubtitleMetadata(data);
  } catch {
    return null;
  }
}

export async function inspectUrl(
  rawUrl: string,
): Promise<{ ok: true; data: InspectResult } | { ok: false; errorUz: string; errorRaw?: string }> {
  const url = rawUrl.trim();
  if (!url || !/^https?:\/\//i.test(url)) {
    return {
      ok: false,
      errorUz: "Iltimos, to'g'ri video yoki pleylist havolasini kiriting (https://... bilan boshlanishi kerak).",
    };
  }

  const ytDlpPath = resolveBinaryPath('yt-dlp');
  const denoPath = resolveBinaryPath('deno');

  const playlistMode = isLikelyPlaylistUrl(url);
  const args = [
    '--dump-single-json',
    '--no-warnings',
    '--ignore-errors',
    '--js-runtimes',
    `deno:${denoPath}`,
  ];

  if (playlistMode) {
    args.push('--flat-playlist', '--yes-playlist');
  } else {
    args.push('--no-playlist');
  }
  args.push(url);

  try {
    const { stdout } = await execFileAsync(ytDlpPath, args, {
      timeout: 45000,
      maxBuffer: 20 * 1024 * 1024,
      windowsHide: true,
      env: {
        ...process.env,
        PATH: getExecutionEnvPath(),
      },
    });

    const trimmed = stdout.trim();
    const jsonLine = trimmed.split(/\r?\n/).find((line) => line.trim().startsWith('{')) ?? trimmed;
    const data = JSON.parse(jsonLine) as RawYtDlpJson;

    if (data._type === 'playlist' && Array.isArray(data.entries) && data.entries.length > 0) {
      const validEntries: PlaylistEntry[] = data.entries
        .filter((e): e is RawYtDlpEntry => Boolean(e && (e.title || e.id)))
        .filter((e) => e.title !== '[Deleted video]' && e.title !== '[Private video]')
        .map((e, idx) => ({
          id: e.id || `entry-${idx}`,
          url: buildEntryUrl(e, url),
          title: e.title || `Video #${idx + 1}`,
          channel: e.channel || e.uploader || data.channel || data.uploader || '',
          durationSec: typeof e.duration === 'number' ? Math.round(e.duration) : null,
          thumbnail: pickThumbnail(e),
          index: idx + 1,
        }));

      if (validEntries.length === 0) {
        return {
          ok: false,
          errorUz: "Pleylist bo'sh yoki undagi videolar o'chirilgan.",
        };
      }

      const playlist: PlaylistInfo = {
        id: data.id || `pl-${Date.now()}`,
        url,
        title: data.title || 'Pleylist',
        channel: data.channel || data.uploader || '',
        count: validEntries.length,
        entries: validEntries,
      };
      return { ok: true, data: { kind: 'playlist', playlist } };
    }

    const heights = new Set<number>();
    for (const fmt of data.formats ?? []) {
      if (fmt.height && fmt.vcodec && fmt.vcodec !== 'none') {
        heights.add(fmt.height);
      }
    }

    const subMeta = extractSubtitleMetadata(data);

    const video: VideoInfo = {
      id: data.id || `vid-${Date.now()}`,
      url: buildEntryUrl(data, url),
      title: data.title || 'Nomsiz video',
      channel: data.channel || data.uploader || '',
      durationSec: typeof data.duration === 'number' ? Math.round(data.duration) : null,
      thumbnail: pickThumbnail(data),
      availableHeights: Array.from(heights).sort((a, b) => b - a),
      manualSubLangs: subMeta.manualSubLangs,
      autoOrigSubLang: subMeta.autoOrigSubLang,
      autoOrigSubLangs: subMeta.autoOrigSubLangs,
    };

    return { ok: true, data: { kind: 'video', video } };
  } catch (err: unknown) {
    const stderr =
      typeof err === 'object' && err !== null && 'stderr' in err
        ? String((err as { stderr?: unknown }).stderr ?? '')
        : err instanceof Error
          ? err.message
          : String(err);

    return {
      ok: false,
      errorUz: mapErrorToUzbek(stderr),
      errorRaw: stderr.slice(0, 1000),
    };
  }
}
