import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import type { DownloadStartRequest } from '../shared/types';

const execFileAsync = promisify(execFile);

export interface SrtCue {
  startMs: number;
  endMs: number;
  lines: string[];
}

const TIMESTAMP_LINE_REGEX =
  /^(\d{1,2}:\d{2}:\d{2}[,.]\d{3})\s*-->\s*(\d{1,2}:\d{2}:\d{2}[,.]\d{3})/;

function parseTimeMs(raw: string): number {
  const normalized = raw.trim().replace(',', '.');
  const [hms, msStr = '0'] = normalized.split('.');
  const parts = hms.split(':').map(Number);
  const [h = 0, m = 0, s = 0] = parts.length === 3 ? parts : [0, parts[0] ?? 0, parts[1] ?? 0];
  const ms = Number(msStr.padEnd(3, '0').slice(0, 3));
  return ((h * 3600 + m * 60 + s) * 1000) + ms;
}

function formatSrtTime(totalMs: number): string {
  const clamped = Math.max(0, Math.round(totalMs));
  const ms = clamped % 1000;
  const totalSec = Math.floor(clamped / 1000);
  const s = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const m = totalMin % 60;
  const h = Math.floor(totalMin / 60);
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const pad3 = (n: number) => String(n).padStart(3, '0');
  return `${pad2(h)}:${pad2(m)}:${pad2(s)},${pad3(ms)}`;
}

function cleanCueLine(raw: string): string {
  return raw
    .replace(/<\d{2}:\d{2}:\d{2}[.,]\d{3}>/g, '')
    .replace(/<\/?[a-zA-Z][^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Parses an SRT file robustly even when YouTube/FFmpeg cues contain leading blank lines.
 */
export function parseSrtCues(content: string): SrtCue[] {
  const rawLines = content.replace(/^\uFEFF/, '').split(/\r?\n/);
  const timestampIndices: number[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    if (TIMESTAMP_LINE_REGEX.test(rawLines[i].trim())) {
      timestampIndices.push(i);
    }
  }

  const cues: SrtCue[] = [];
  for (let t = 0; t < timestampIndices.length; t++) {
    const tsLineIdx = timestampIndices[t];
    const nextTsLineIdx = t + 1 < timestampIndices.length ? timestampIndices[t + 1] : rawLines.length;

    // If the line immediately before `nextTsLineIdx` is a numeric cue index (1, 2, 3...), exclude it
    let bodyEnd = nextTsLineIdx;
    if (
      t + 1 < timestampIndices.length &&
      bodyEnd - 1 > tsLineIdx &&
      /^\d+$/.test(rawLines[bodyEnd - 1].trim())
    ) {
      bodyEnd -= 1;
    }

    const match = rawLines[tsLineIdx].trim().match(TIMESTAMP_LINE_REGEX);
    if (!match) continue;

    const startMs = parseTimeMs(match[1]);
    const endMs = parseTimeMs(match[2]);
    if (endMs <= startMs) continue;

    const textLines: string[] = [];
    for (let k = tsLineIdx + 1; k < bodyEnd; k++) {
      const cleaned = cleanCueLine(rawLines[k]);
      if (cleaned) {
        textLines.push(cleaned);
      }
    }

    if (textLines.length > 0) {
      cues.push({ startMs, endMs, lines: textLines });
    }
  }

  return cues;
}

/**
 * Converts YouTube's 2-line roll-up ("karaoke") SRT subtitles into clean, movie-style
 * single-thought subtitles showing ONLY what is currently being spoken:
 * - Strips leading lines that repeat the immediately preceding cue's spoken line.
 * - Merges tiny transition duplicate frames (`10ms` hold cues) into the active cue.
 * - Clamps any overlapping cue timestamps so two cues never stack on screen at once.
 */
export function cleanSrtToMovieStyle(content: string): string {
  const parsed = parseSrtCues(content);
  if (parsed.length === 0) return content;

  const cleaned: SrtCue[] = [];
  let lastSpokenLine = '';

  for (const cue of parsed) {
    let lines = [...cue.lines];

    // Remove consecutive duplicate lines inside the same cue
    lines = lines.filter((line, idx) => idx === 0 || line !== lines[idx - 1]);

    // Strip roll-up history: if the top line repeats what was just spoken in the previous cue, drop it
    while (lines.length > 1 && lastSpokenLine && lines[0] === lastSpokenLine) {
      lines.shift();
    }

    // If the entire cue is purely a repeat of the previous spoken line (e.g. YouTube's 10ms roll-up transition frame)
    if (lines.length === 1 && lastSpokenLine && lines[0] === lastSpokenLine) {
      const prev = cleaned[cleaned.length - 1];
      if (prev && cue.startMs - prev.endMs <= 150) {
        prev.endMs = Math.max(prev.endMs, cue.endMs);
      }
      continue;
    }

    if (lines.length === 0) continue;

    cleaned.push({
      startMs: cue.startMs,
      endMs: cue.endMs,
      lines,
    });
    lastSpokenLine = lines[lines.length - 1];
  }

  // Ensure strictly non-overlapping cues so media players never stack two cues simultaneously
  const finalCues: SrtCue[] = [];
  for (let i = 0; i < cleaned.length; i++) {
    const cur = { ...cleaned[i] };
    if (i + 1 < cleaned.length && cur.endMs > cleaned[i + 1].startMs) {
      cur.endMs = cleaned[i + 1].startMs;
    }
    if (cur.endMs - cur.startMs >= 40) {
      finalCues.push(cur);
    }
  }

  if (finalCues.length === 0) return content;

  return (
    finalCues
      .map(
        (cue, idx) =>
          `${idx + 1}\r\n${formatSrtTime(cue.startMs)} --> ${formatSrtTime(cue.endMs)}\r\n${cue.lines.join('\r\n')}`,
      )
      .join('\r\n\r\n') + '\r\n'
  );
}

function findMatchingSubtitleFiles(videoPath: string): string[] {
  const dir = path.dirname(videoPath);
  const ext = path.extname(videoPath);
  const stem = path.basename(videoPath, ext);
  if (!fs.existsSync(dir)) return [];

  return fs
    .readdirSync(dir)
    .filter((name) => {
      if (!name.toLowerCase().endsWith('.srt')) return false;
      return name === `${stem}.srt` || name.startsWith(`${stem}.`);
    })
    .map((name) => path.join(dir, name));
}

function convertCleanedSrtToLrc(srtContent: string): string {
  const cues = parseSrtCues(srtContent);
  return (
    cues
      .map((c) => {
        const totalCentis = Math.floor(c.startMs / 10);
        const cs = totalCentis % 100;
        const totalSec = Math.floor(totalCentis / 100);
        const s = totalSec % 60;
        const m = Math.floor(totalSec / 60);
        const pad2 = (n: number) => String(n).padStart(2, '0');
        return `[${pad2(m)}:${pad2(s)}.${pad2(cs)}]${c.lines.join(' ')}`;
      })
      .join('\r\n') + '\r\n'
  );
}

export async function postProcessSubtitles(
  finalVideoPath: string | undefined,
  req: DownloadStartRequest,
  ffmpegPath: string,
): Promise<void> {
  if (!finalVideoPath || !req.subtitles.enabled || req.format.mode === 'audio_only') {
    return;
  }

  const srtFiles = findMatchingSubtitleFiles(finalVideoPath);
  if (srtFiles.length === 0) return;

  for (const srtPath of srtFiles) {
    try {
      const raw = fs.readFileSync(srtPath, 'utf-8');
      const cleaned = cleanSrtToMovieStyle(raw);
      fs.writeFileSync(srtPath, cleaned, 'utf-8');
    } catch (err) {
      console.warn('Failed cleaning SRT subtitle:', srtPath, err);
    }
  }

  // Optional: embed cleaned movie-style subtitle directly into the MP4 container
  if (req.subtitles.embedInVideo && fs.existsSync(finalVideoPath)) {
    const primarySrt = srtFiles[0];
    const tempVideo = `${finalVideoPath}.submux.mp4`;
    try {
      await execFileAsync(
        ffmpegPath,
        [
          '-y',
          '-i',
          finalVideoPath,
          '-i',
          primarySrt,
          '-map',
          '0',
          '-map',
          '1:0',
          '-c',
          'copy',
          '-c:s',
          'mov_text',
          tempVideo,
        ],
        { timeout: 120000, windowsHide: true },
      );
      if (fs.existsSync(tempVideo) && fs.statSync(tempVideo).size > 0) {
        fs.renameSync(tempVideo, finalVideoPath);
      }
    } catch (err) {
      console.warn('Failed embedding cleaned subtitle into MP4:', err);
      if (fs.existsSync(tempVideo)) {
        fs.rmSync(tempVideo, { force: true });
      }
    }
  }

  // Convert cleaned SRT into target subtitle format if user selected VTT / ASS / LRC
  const targetFmt = req.subtitles.format;
  if (targetFmt !== 'srt') {
    for (const srtPath of srtFiles) {
      const outPath = srtPath.replace(/\.srt$/i, `.${targetFmt}`);
      try {
        if (targetFmt === 'lrc') {
          const cleanedSrt = fs.readFileSync(srtPath, 'utf-8');
          fs.writeFileSync(outPath, convertCleanedSrtToLrc(cleanedSrt), 'utf-8');
          fs.rmSync(srtPath, { force: true });
        } else {
          await execFileAsync(ffmpegPath, ['-y', '-i', srtPath, outPath], {
            timeout: 30000,
            windowsHide: true,
          });
          if (fs.existsSync(outPath) && fs.statSync(outPath).size > 0) {
            fs.rmSync(srtPath, { force: true });
          }
        }
      } catch (err) {
        console.warn(`Failed converting cleaned SRT to ${targetFmt}:`, err);
      }
    }
  }
}
