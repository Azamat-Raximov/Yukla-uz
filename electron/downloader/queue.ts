import { Notification } from 'electron';
import { spawn, type ChildProcess, type ChildProcessWithoutNullStreams } from 'node:child_process';
import fs from 'node:fs';
import type { DownloadProgressEvent, DownloadStartRequest } from '../shared/types';
import { getExecutionEnvPath, resolveBinaryPath, resolveFfmpegDir } from '../binaries/manager';
import { ensureDirSync } from '../utils/fsSafe';
import { buildYtDlpArgs, type BuildArgsOptions } from './argsBuilder';
import { mapErrorToUzbek } from './errorMapper';
import { inspectSubtitleTracks } from './inspector';
import { parseProgressLine } from './progressParser';
import { postProcessSubtitles } from './subtitleCleaner';

function isSubtitleRateLimitError(stderr: string): boolean {
  const lower = stderr.toLowerCase();
  return (
    lower.includes('unable to download video subtitles') &&
    (lower.includes('429') || lower.includes('too many requests'))
  );
}

export class DownloadQueueManager {
  private pending: DownloadStartRequest[] = [];
  private active = new Map<string, ChildProcess | null>();
  private canceled = new Set<string>();
  private maxConcurrent = 2;
  private emitProgress: (event: DownloadProgressEvent) => void;
  private isWindowFocused: () => boolean;
  private batchHadWork = false;
  private lastLaunchAt = 0;

  constructor(
    emitProgress: (event: DownloadProgressEvent) => void,
    isWindowFocused: () => boolean,
  ) {
    this.emitProgress = emitProgress;
    this.isWindowFocused = isWindowFocused;
  }

  setMaxConcurrent(n: number): void {
    this.maxConcurrent = Math.min(5, Math.max(1, Math.round(n)));
    this.pump();
  }

  enqueue(items: DownloadStartRequest[]): void {
    for (const item of items) {
      this.canceled.delete(item.queueId);
      const alreadyPending = this.pending.some((p) => p.queueId === item.queueId);
      if (!alreadyPending && !this.active.has(item.queueId)) {
        this.pending.push(item);
        this.batchHadWork = true;
      }
    }
    this.pump();
  }

  cancel(queueId: string): void {
    this.canceled.add(queueId);
    this.pending = this.pending.filter((p) => p.queueId !== queueId);
    const proc = this.active.get(queueId);
    if (proc) {
      proc.kill('SIGTERM');
    }
    this.active.delete(queueId);
    this.emitProgress({
      queueId,
      status: 'canceled',
      percent: 0,
      speed: '',
      eta: '',
      totalSize: '',
    });
    this.pump();
  }

  cancelAll(): void {
    for (const p of this.pending) {
      this.canceled.add(p.queueId);
      this.emitProgress({
        queueId: p.queueId,
        status: 'canceled',
        percent: 0,
        speed: '',
        eta: '',
        totalSize: '',
      });
    }
    this.pending = [];
    for (const [id, proc] of this.active.entries()) {
      this.canceled.add(id);
      if (proc) proc.kill('SIGTERM');
      this.emitProgress({
        queueId: id,
        status: 'canceled',
        percent: 0,
        speed: '',
        eta: '',
        totalSize: '',
      });
    }
    this.active.clear();
    this.batchHadWork = false;
  }

  shutdown(): void {
    this.pending = [];
    for (const proc of this.active.values()) {
      try {
        proc?.kill('SIGTERM');
      } catch {
        // ignore
      }
    }
    this.active.clear();
  }

  private pump(): void {
    while (this.active.size < this.maxConcurrent && this.pending.length > 0) {
      const next = this.pending.shift();
      if (!next || this.canceled.has(next.queueId)) continue;
      this.active.set(next.queueId, null);
      void this.prepareAndRun(next);
    }

    if (this.active.size === 0 && this.pending.length === 0 && this.batchHadWork) {
      this.batchHadWork = false;
      if (!this.isWindowFocused() && Notification.isSupported()) {
        new Notification({
          title: 'Yukla Uz',
          body: 'Yuklab olish jarayoni yakunlandi!',
        }).show();
      }
    }
  }

  private async prepareAndRun(req: DownloadStartRequest): Promise<void> {
    this.emitProgress({
      queueId: req.queueId,
      status: 'downloading',
      percent: 0,
      speed: '',
      eta: '',
      totalSize: '',
    });

    // Stagger concurrent batch launches slightly so 5-10 simultaneous items don't hit YouTube at once
    const now = Date.now();
    const gap = 650;
    const waitMs = Math.max(0, this.lastLaunchAt + gap - now);
    this.lastLaunchAt = now + waitMs;
    if (waitMs > 0) {
      await new Promise((r) => setTimeout(r, waitMs));
      if (this.canceled.has(req.queueId)) {
        this.active.delete(req.queueId);
        this.pump();
        return;
      }
    }

    let enrichedReq = req;
    if (
      req.subtitles.enabled &&
      req.format.mode !== 'audio_only' &&
      !Array.isArray(req.manualSubLangs)
    ) {
      const subMeta = await inspectSubtitleTracks(req.url);
      if (this.canceled.has(req.queueId)) {
        this.active.delete(req.queueId);
        this.pump();
        return;
      }
      if (subMeta) {
        enrichedReq = {
          ...req,
          manualSubLangs: subMeta.manualSubLangs,
          autoOrigSubLang: subMeta.autoOrigSubLang,
          autoOrigSubLangs: subMeta.autoOrigSubLangs,
        };
      }
    }

    this.spawnAttempt(enrichedReq);
  }

  private spawnAttempt(req: DownloadStartRequest, options?: BuildArgsOptions): void {
    let lastOutputPath: string | undefined;
    let confirmedFinalPath: string | undefined;
    let lastPercent = 0;
    let lastSpeed = '';
    let lastEta = '';
    let lastTotalSize = '';
    const stderrChunks: string[] = [];

    let proc: ChildProcessWithoutNullStreams;
    try {
      const ytDlpPath = resolveBinaryPath('yt-dlp');
      const denoPath = resolveBinaryPath('deno');
      const ffmpegDir = resolveFfmpegDir();
      const { targetDir, args } = buildYtDlpArgs(req, ffmpegDir, denoPath, options);
      ensureDirSync(targetDir);

      proc = spawn(ytDlpPath, args, {
        windowsHide: true,
        env: {
          ...process.env,
          PATH: getExecutionEnvPath(),
        },
      });
    } catch (err) {
      this.active.delete(req.queueId);
      const msg = err instanceof Error ? err.message : String(err);
      this.emitProgress({
        queueId: req.queueId,
        status: 'error',
        percent: 0,
        speed: '',
        eta: '',
        totalSize: '',
        errorUz: mapErrorToUzbek(msg),
        errorRaw: msg,
      });
      this.pump();
      return;
    }

    this.active.set(req.queueId, proc);

    let stdoutBuffer = '';
    proc.stdout.on('data', (chunk: Buffer) => {
      stdoutBuffer += chunk.toString('utf-8');
      const lines = stdoutBuffer.split(/\r?\n/);
      stdoutBuffer = lines.pop() ?? '';

      for (const line of lines) {
        const parsed = parseProgressLine(line);
        if (!parsed) continue;

        if (parsed.outputPath) lastOutputPath = parsed.outputPath;
        if (parsed.isFinalAfterMove && parsed.outputPath) {
          confirmedFinalPath = parsed.outputPath;
        }
        if (typeof parsed.percent === 'number') lastPercent = parsed.percent;
        if (parsed.speed !== undefined) lastSpeed = parsed.speed;
        if (parsed.eta !== undefined) lastEta = parsed.eta;
        if (parsed.totalSize !== undefined) lastTotalSize = parsed.totalSize;

        if (parsed.stage && parsed.stage !== 'done') {
          this.emitProgress({
            queueId: req.queueId,
            status: parsed.stage,
            percent: lastPercent,
            speed: lastSpeed,
            eta: lastEta,
            totalSize: lastTotalSize,
            outputPath: lastOutputPath,
          });
        }
      }
    });

    proc.stderr.on('data', (chunk: Buffer) => {
      stderrChunks.push(chunk.toString('utf-8'));
    });

    proc.on('close', (code) => {
      if (this.canceled.has(req.queueId)) {
        this.active.delete(req.queueId);
        this.pump();
        return;
      }

      if (stdoutBuffer.trim()) {
        const parsed = parseProgressLine(stdoutBuffer);
        if (parsed?.outputPath) lastOutputPath = parsed.outputPath;
        if (parsed?.isFinalAfterMove && parsed.outputPath) {
          confirmedFinalPath = parsed.outputPath;
        }
      }

      const finalFileSucceeded = Boolean(
        confirmedFinalPath &&
          !confirmedFinalPath.endsWith('.part') &&
          fs.existsSync(confirmedFinalPath) &&
          fs.statSync(confirmedFinalPath).size > 0,
      );

      if (code === 0 || finalFileSucceeded) {
        const resolvedOutput = confirmedFinalPath ?? lastOutputPath;
        const finishSuccess = () => {
          this.active.delete(req.queueId);
          this.emitProgress({
            queueId: req.queueId,
            status: 'done',
            percent: 100,
            speed: '',
            eta: '',
            totalSize: lastTotalSize,
            outputPath: resolvedOutput,
          });
          this.pump();
        };

        if (req.subtitles.enabled && req.format.mode !== 'audio_only' && !options?.skipSubtitles) {
          this.emitProgress({
            queueId: req.queueId,
            status: 'converting',
            percent: 99,
            speed: '',
            eta: '',
            totalSize: lastTotalSize,
            outputPath: resolvedOutput,
          });
          void postProcessSubtitles(resolvedOutput, req, resolveBinaryPath('ffmpeg')).finally(
            finishSuccess,
          );
        } else {
          finishSuccess();
        }
        return;
      }

      const rawErr = stderrChunks.join('').trim();

      // If YouTube rate-limited an auto-translated subtitle (HTTP 429) before downloading the video,
      // automatically retry downloading the video without the blocked translated subtitle track
      // so batch downloads of 5-10 videos never get stuck on a 429 error!
      if (!options?.skipSubtitles && isSubtitleRateLimitError(rawErr)) {
        this.spawnAttempt(req, { skipSubtitles: true });
        return;
      }

      this.active.delete(req.queueId);
      this.emitProgress({
        queueId: req.queueId,
        status: 'error',
        percent: lastPercent,
        speed: '',
        eta: '',
        totalSize: lastTotalSize,
        errorUz: mapErrorToUzbek(rawErr),
        errorRaw: rawErr.slice(0, 1500),
      });
      this.pump();
    });

    proc.on('error', (err) => {
      this.active.delete(req.queueId);
      if (!this.canceled.has(req.queueId)) {
        this.emitProgress({
          queueId: req.queueId,
          status: 'error',
          percent: 0,
          speed: '',
          eta: '',
          totalSize: '',
          errorUz: mapErrorToUzbek(err.message),
          errorRaw: err.message,
        });
      }
      this.pump();
    });
  }
}
