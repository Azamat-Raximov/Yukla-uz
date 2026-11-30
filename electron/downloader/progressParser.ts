export interface ParsedProgressUpdate {
  stage?: 'downloading' | 'merging' | 'converting' | 'done';
  percent?: number;
  speed?: string;
  eta?: string;
  totalSize?: string;
  outputPath?: string;
  isFinalAfterMove?: boolean;
}

const YUKLA_PROGRESS_PREFIX = 'YUKLA_PROGRESS:';

const DOWNLOAD_REGEX =
  /\[download\]\s+(\d+(?:\.\d+)?)%\s+of\s+~?\s*([^\s]+)(?:\s+at\s+([^\s]+))?(?:\s+ETA\s+([^\s]+))?/i;

const DESTINATION_REGEX = /\[download\]\s+Destination:\s+(.+)$/i;
const ALREADY_DOWNLOADED_REGEX = /\[download\]\s+(.+?)\s+has already been downloaded/i;
const MERGER_REGEX = /\[Merger\]\s+Merging formats into\s+"(.+?)"/i;
const EXTRACT_AUDIO_REGEX = /\[ExtractAudio\]\s+Destination:\s+(.+)$/i;
const VIDEO_REMUX_REGEX = /\[VideoRemuxer\]\s+Remuxing video from .+ to .+; Destination:\s+(.+)$/i;
const FINAL_PATH_REGEX = /^YUKLA_FINAL_PATH:(.+)$/;

function formatByteCount(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

function cleanTemplateField(raw: string | undefined): string {
  if (!raw) return '';
  const t = raw.trim();
  if (!t || t === 'NA' || t.includes('Unknown')) return '';
  return t;
}

function parseTemplateProgress(payload: string): ParsedProgressUpdate | null {
  const parts = payload.split('|');
  if (parts.length < 6) return null;

  const [dlStr, totalStr, estStr, pctStr, speedStr, etaStr] = parts;
  const downloaded = Number(dlStr);
  const totalExact = Number(totalStr);
  const totalEst = Number(estStr);
  const totalBytes =
    Number.isFinite(totalExact) && totalExact > 0
      ? totalExact
      : Number.isFinite(totalEst) && totalEst > 0
        ? totalEst
        : 0;

  let percent: number | undefined;
  if (Number.isFinite(downloaded) && downloaded >= 0 && totalBytes > 0) {
    percent = Math.min(100, Math.max(0, (downloaded / totalBytes) * 100));
  } else {
    const m = pctStr?.match(/(\d+(?:\.\d+)?)/);
    if (m) {
      percent = Math.min(100, Math.max(0, Number.parseFloat(m[1])));
    }
  }

  let totalSize = '';
  if (totalBytes > 0 && Number.isFinite(downloaded) && downloaded >= 0) {
    totalSize = `${formatByteCount(downloaded)} / ${formatByteCount(totalBytes)}`;
  } else if (totalBytes > 0) {
    totalSize = formatByteCount(totalBytes);
  } else if (Number.isFinite(downloaded) && downloaded > 0) {
    totalSize = formatByteCount(downloaded);
  }

  return {
    stage: 'downloading',
    percent,
    totalSize,
    speed: cleanTemplateField(speedStr),
    eta: cleanTemplateField(etaStr),
  };
}

export function parseProgressLine(rawLine: string): ParsedProgressUpdate | null {
  const line = rawLine.trim();
  if (!line) return null;

  if (line.startsWith(YUKLA_PROGRESS_PREFIX)) {
    return parseTemplateProgress(line.slice(YUKLA_PROGRESS_PREFIX.length));
  }

  const finalPathMatch = line.match(FINAL_PATH_REGEX);
  if (finalPathMatch) {
    return {
      stage: 'done',
      percent: 100,
      outputPath: finalPathMatch[1].trim(),
      isFinalAfterMove: true,
    };
  }

  const dlMatch = line.match(DOWNLOAD_REGEX);
  if (dlMatch) {
    const percent = Math.min(100, Math.max(0, Number.parseFloat(dlMatch[1])));
    const totalSize = dlMatch[2] || '';
    const speed = dlMatch[3] && dlMatch[3] !== 'Unknown' ? dlMatch[3] : '';
    const eta = dlMatch[4] && dlMatch[4] !== 'Unknown' ? dlMatch[4] : '';
    return {
      stage: 'downloading',
      percent,
      totalSize,
      speed,
      eta,
    };
  }

  const mergerMatch = line.match(MERGER_REGEX);
  if (mergerMatch) {
    return {
      stage: 'merging',
      percent: 99,
      outputPath: mergerMatch[1].trim(),
    };
  }

  const extractAudioMatch = line.match(EXTRACT_AUDIO_REGEX);
  if (extractAudioMatch) {
    return {
      stage: 'converting',
      percent: 99,
      outputPath: extractAudioMatch[1].trim(),
    };
  }

  const remuxMatch = line.match(VIDEO_REMUX_REGEX);
  if (remuxMatch) {
    return {
      stage: 'converting',
      percent: 99,
      outputPath: remuxMatch[1].trim(),
    };
  }

  const alreadyMatch = line.match(ALREADY_DOWNLOADED_REGEX);
  if (alreadyMatch) {
    return {
      stage: 'done',
      percent: 100,
      outputPath: alreadyMatch[1].trim(),
    };
  }

  const destMatch = line.match(DESTINATION_REGEX);
  if (destMatch) {
    return {
      stage: 'downloading',
      outputPath: destMatch[1].trim(),
    };
  }

  if (
    line.includes('[ExtractAudio]') ||
    line.includes('[SubtitlesConvertor]') ||
    line.includes('[EmbedThumbnail]')
  ) {
    return {
      stage: 'converting',
      percent: 99,
    };
  }

  return null;
}
