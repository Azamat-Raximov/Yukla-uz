import path from 'node:path';
import type { DownloadStartRequest } from '../shared/types';

export interface BuildArgsOptions {
  skipSubtitles?: boolean;
  forceOrigSubFallback?: boolean;
}

export function extractSubtitleMetadata(data: {
  subtitles?: Record<string, unknown>;
  automatic_captions?: Record<string, unknown>;
  language?: string;
}): {
  manualSubLangs: string[];
  autoOrigSubLang: string | null;
  autoOrigSubLangs: string[];
} {
  const manualSubLangs = Object.keys(data.subtitles ?? {}).filter(
    (k) => k && k !== 'live_chat',
  );
  const autoKeys = Object.keys(data.automatic_captions ?? {}).filter(
    (k) => k && k !== 'live_chat',
  );
  const autoOrigSubLangs = autoKeys.filter((k) => k.endsWith('-orig'));

  const vidBase = (data.language || '').split('-')[0]?.toLowerCase() ?? '';
  const primaryOrig =
    (vidBase
      ? autoOrigSubLangs.find((k) => k.toLowerCase() === `${vidBase}-orig`) ??
        autoOrigSubLangs.find((k) => k.toLowerCase().startsWith(`${vidBase}-`))
      : undefined) ??
    autoOrigSubLangs.find((k) => k.toLowerCase() === 'en-orig') ??
    autoOrigSubLangs[0] ??
    (data.language && autoKeys.includes(data.language) ? data.language : null);

  return {
    manualSubLangs,
    autoOrigSubLang: primaryOrig,
    autoOrigSubLangs,
  };
}

export function sanitizeFolderName(name: string): string {
  return (
    name
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80) || 'Pleylist'
  );
}

export function resolveTargetDir(req: DownloadStartRequest): string {
  return req.playlistTitle && req.createPlaylistSubfolder
    ? path.join(req.downloadDir, sanitizeFolderName(req.playlistTitle))
    : req.downloadDir;
}

function pickMatchingManualLang(manualLangs: string[], pref: string): string | null {
  if (manualLangs.length === 0) return null;

  if (pref === 'all') {
    return manualLangs.join(',');
  }

  if (pref === 'auto' || pref === 'uz,ru,en') {
    for (const prefix of ['uz', 'ru', 'en']) {
      const hit = manualLangs.find((l) => l === prefix || l.startsWith(`${prefix}-`));
      if (hit) return hit;
    }
    return manualLangs[0];
  }

  const p = pref.toLowerCase();
  const exactOrPrefix = manualLangs.find(
    (l) => l.toLowerCase() === p || l.toLowerCase().startsWith(`${p}-`),
  );
  return exactOrPrefix ?? null;
}

function pickMatchingOrigAutoLang(
  origLangs: string[] | undefined,
  primaryOrig: string | null | undefined,
  pref: string,
): string | null {
  const p = pref.toLowerCase();
  const candidates = [...(origLangs ?? [])];
  if (primaryOrig && !candidates.includes(primaryOrig)) {
    candidates.unshift(primaryOrig);
  }

  return (
    candidates.find((k) => k.toLowerCase() === `${p}-orig`) ??
    candidates.find((k) => k.toLowerCase().startsWith(`${p}-`) && k.toLowerCase().endsWith('-orig')) ??
    candidates.find((k) => k.toLowerCase() === p) ??
    null
  );
}

function appendSubtitleArgs(
  args: string[],
  req: DownloadStartRequest,
  options?: BuildArgsOptions,
): void {
  const pref = req.subtitles.language.trim() || 'auto';
  const isAutoMode = pref === 'auto' || pref === 'uz,ru,en' || Boolean(options?.forceOrigSubFallback);

  if (Array.isArray(req.manualSubLangs)) {
    const matchedAuthorSub = pickMatchingManualLang(
      req.manualSubLangs,
      options?.forceOrigSubFallback ? 'auto' : pref,
    );
    if (matchedAuthorSub) {
      // 1. Author uploaded subtitle matching the requested language
      args.push('--write-subs', '--sub-langs', matchedAuthorSub);
    } else if (isAutoMode || pref === 'all') {
      // 2. Auto mode & no author subtitle -> YouTube's generated speech caption in video's primary language
      const ytGeneratedLang = req.autoOrigSubLang || '.*-orig';
      args.push('--write-auto-subs', '--sub-langs', ytGeneratedLang);
    } else {
      // 3. User explicitly chose a language (e.g. 'en', 'uz', 'ru'):
      //    Check ALL `-orig` tracks (important on YouTube Multi-Language Audio videos where
      //    `autoOrigSubLangs` has `['bn-orig', 'en-orig', 'ru-orig', ...]`). Using `en-orig`
      //    directly avoids YouTube's `tlang=en` endpoint which triggers HTTP 429!
      const matchedOrig = pickMatchingOrigAutoLang(
        req.autoOrigSubLangs,
        req.autoOrigSubLang,
        pref,
      );
      if (matchedOrig) {
        args.push('--write-auto-subs', '--sub-langs', matchedOrig);
      } else {
        args.push('--write-auto-subs', '--sub-langs', pref, '--sleep-subtitles', '3');
      }
    }
  } else {
    // Fallback if metadata inspection was unavailable
    if (isAutoMode || pref === 'all') {
      args.push('--write-subs', '--write-auto-subs', '--sub-langs', '.*-orig');
    } else {
      args.push('--write-subs', '--write-auto-subs', '--sub-langs', `${pref}-orig`, '--sleep-subtitles', '2');
    }
  }

  // Always convert to SRT first so our movie-style subtitle cleaner can strip YouTube's
  // 2-line roll-up duplicates cleanly before optional conversion (VTT/ASS/LRC) or MP4 embedding.
  args.push('--convert-subs', 'srt');
}

export function buildYtDlpArgs(
  req: DownloadStartRequest,
  binDir: string,
  denoPath: string,
  options?: BuildArgsOptions,
): { targetDir: string; args: string[] } {
  const targetDir = resolveTargetDir(req);

  const args: string[] = [
    '--progress',
    '--newline',
    '--progress-delta',
    '0.25',
    '--progress-template',
    'download:YUKLA_PROGRESS:%(progress.downloaded_bytes)s|%(progress.total_bytes)s|%(progress.total_bytes_estimate)s|%(progress._percent_str)s|%(progress._speed_str)s|%(progress._eta_str)s',
    '--no-playlist',
    '--continue',
    '--retries',
    '15',
    '--fragment-retries',
    '15',
    '--retry-sleep',
    'linear=1::2',
    '--no-warnings',
    '--ffmpeg-location',
    binDir,
    '--js-runtimes',
    `deno:${denoPath}`,
    '-o',
    path.join(targetDir, '%(title).180B.%(ext)s'),
    '--print',
    'after_move:YUKLA_FINAL_PATH:%(filepath)s',
  ];

  const { mode, videoQuality, audioFormat } = req.format;

  if (mode === 'audio_only') {
    args.push('-f', 'bestaudio/best', '-x', '--audio-format', audioFormat, '--audio-quality', '0');
  } else if (mode === 'video_only') {
    const heightFilter = videoQuality === 'best' ? '' : `[height<=${videoQuality}]`;
    args.push('-f', `bestvideo${heightFilter}[ext=mp4]/bestvideo${heightFilter}/bestvideo`);
    args.push('--remux-video', 'mp4');
  } else {
    const heightFilter = videoQuality === 'best' ? '' : `[height<=${videoQuality}]`;
    args.push(
      '-f',
      `bestvideo${heightFilter}[ext=mp4]+bestaudio[ext=m4a]/bestvideo${heightFilter}+bestaudio/best${heightFilter}/best`,
    );
    args.push('--merge-output-format', 'mp4');
  }

  if (req.embedThumbnail) {
    args.push('--embed-thumbnail');
  }

  if (req.subtitles.enabled && mode !== 'audio_only' && !options?.skipSubtitles) {
    appendSubtitleArgs(args, req, options);
  }

  args.push(req.url);
  return { targetDir, args };
}

export function isLikelyPlaylistUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    const listParam = parsed.searchParams.get('list');
    if (parsed.pathname.includes('/playlist')) return true;
    if (listParam && !listParam.startsWith('RD')) return true;
    return false;
  } catch {
    return false;
  }
}
