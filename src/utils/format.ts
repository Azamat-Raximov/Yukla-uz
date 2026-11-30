import type { AudioFormat, DownloadFormatSelection, DownloadMode, VideoContainer, VideoQuality } from '../types';

export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || seconds <= 0) return '';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export const MODE_OPTIONS: Array<{ value: DownloadMode; label: string }> = [
  { value: 'video_audio', label: 'Video + Ovoz' },
  { value: 'video_only', label: 'Faqat video' },
  { value: 'audio_only', label: 'Faqat ovoz' },
];

export const VIDEO_QUALITY_OPTIONS: Array<{ value: VideoQuality; label: string }> = [
  { value: 'best', label: 'Eng yuqori sifat' },
  { value: '2160', label: '2160p (4K)' },
  { value: '1440', label: '1440p (2K)' },
  { value: '1080', label: '1080p (Full HD)' },
  { value: '720', label: '720p (HD)' },
  { value: '480', label: '480p' },
  { value: '360', label: '360p' },
];

export const VIDEO_CONTAINER_OPTIONS: Array<{ value: VideoContainer; label: string }> = [
  { value: 'mp4', label: 'MP4' },
  { value: 'mkv', label: 'MKV' },
  { value: 'webm', label: 'WebM' },
];

export const AUDIO_FORMAT_OPTIONS: Array<{ value: AudioFormat; label: string }> = [
  { value: 'mp3', label: 'MP3 (eng yaxshi sifat)' },
  { value: 'm4a', label: 'M4A (AAC)' },
  { value: 'wav', label: 'WAV (siqilmagan)' },
  { value: 'opus', label: 'OPUS' },
  { value: 'flac', label: 'FLAC (yo\'qotishsiz)' },
];

export function describeFormatBadge(fmt: DownloadFormatSelection): string {
  if (fmt.mode === 'audio_only') {
    return `Audio · ${fmt.audioFormat.toUpperCase()}`;
  }
  const qLabel = fmt.videoQuality === 'best' ? 'Maksimal' : `${fmt.videoQuality}p`;
  const kind = fmt.mode === 'video_only' ? 'Faqat video · MP4' : 'MP4';
  return `${qLabel} · ${kind}`;
}
