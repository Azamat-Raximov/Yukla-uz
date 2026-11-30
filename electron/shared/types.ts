export type DownloadMode = 'video_audio' | 'video_only' | 'audio_only';

export type SubtitleFormat = 'srt' | 'vtt' | 'ass' | 'lrc';

export type VideoContainer = 'mp4' | 'mkv' | 'webm';

export type VideoQuality = 'best' | '2160' | '1440' | '1080' | '720' | '480' | '360';

export type AudioFormat = 'mp3' | 'm4a' | 'wav' | 'opus' | 'flac';

export type VisibleBinaryId = 'yt-dlp' | 'ffmpeg' | 'deno';

export type InternalBinaryId = VisibleBinaryId | 'ffprobe' | 'AtomicParsley';

export interface SubtitleOptions {
  enabled: boolean;
  format: SubtitleFormat;
  language: string; // e.g., 'uz,ru,en' or 'all'
  embedInVideo: boolean;
}

export interface DownloadFormatSelection {
  mode: DownloadMode;
  videoQuality: VideoQuality;
  videoContainer: VideoContainer;
  audioFormat: AudioFormat;
}

export interface AppConfig {
  setupCompleted: boolean;
  welcomeShown: boolean;
  downloadDir: string;
  maxConcurrent: number;
  embedThumbnail: boolean;
  createPlaylistSubfolder: boolean;
  subtitles: SubtitleOptions;
  defaultFormat: DownloadFormatSelection;
}

export interface VisibleBinarySpec {
  id: VisibleBinaryId;
  displayName: string;
  reasonUz: string;
  executableName: string;
}

export interface BinaryStatusItem {
  id: VisibleBinaryId;
  displayName: string;
  reasonUz: string;
  installed: boolean;
  source: 'managed' | 'system' | 'missing';
  resolvedPath: string | null;
  version: string | null;
}

export interface BinaryCheckResult {
  allInstalled: boolean;
  visible: BinaryStatusItem[];
}

export interface BinaryProgressEvent {
  id: VisibleBinaryId;
  stage: 'pending' | 'downloading' | 'extracting' | 'done' | 'error';
  percent: number;
  receivedBytes: number;
  totalBytes: number;
  errorUz?: string;
}

export interface VideoInfo {
  id: string;
  url: string;
  title: string;
  channel: string;
  durationSec: number | null;
  thumbnail: string | null;
  availableHeights: number[];
  manualSubLangs?: string[];
  autoOrigSubLang?: string | null;
  autoOrigSubLangs?: string[];
  playlistTitle?: string;
}

export interface PlaylistEntry {
  id: string;
  url: string;
  title: string;
  channel: string;
  durationSec: number | null;
  thumbnail: string | null;
  index: number;
}

export interface PlaylistInfo {
  id: string;
  url: string;
  title: string;
  channel: string;
  count: number;
  entries: PlaylistEntry[];
}

export type InspectResult =
  | { kind: 'video'; video: VideoInfo }
  | { kind: 'playlist'; playlist: PlaylistInfo };

export type QueueItemStatus =
  | 'queued'
  | 'downloading'
  | 'merging'
  | 'converting'
  | 'done'
  | 'error'
  | 'canceled';

export interface QueueItem {
  queueId: string;
  videoId: string;
  url: string;
  title: string;
  channel: string;
  durationSec: number | null;
  thumbnail: string | null;
  playlistTitle?: string;
  manualSubLangs?: string[];
  autoOrigSubLang?: string | null;
  autoOrigSubLangs?: string[];
  format: DownloadFormatSelection;
  subtitles: SubtitleOptions;
  status: QueueItemStatus;
  percent: number;
  speed: string;
  eta: string;
  totalSize: string;
  outputPath?: string;
  errorUz?: string;
  errorRaw?: string;
}

export interface DownloadStartRequest {
  queueId: string;
  url: string;
  title: string;
  playlistTitle?: string;
  manualSubLangs?: string[];
  autoOrigSubLang?: string | null;
  autoOrigSubLangs?: string[];
  format: DownloadFormatSelection;
  subtitles: SubtitleOptions;
  downloadDir: string;
  embedThumbnail: boolean;
  createPlaylistSubfolder: boolean;
}

export interface DownloadProgressEvent {
  queueId: string;
  status: QueueItemStatus;
  percent: number;
  speed: string;
  eta: string;
  totalSize: string;
  outputPath?: string;
  errorUz?: string;
  errorRaw?: string;
}

export interface YuklaUzAPI {
  binaries: {
    check: () => Promise<BinaryCheckResult>;
    installAll: () => Promise<{ ok: boolean; errorUz?: string }>;
    updateYtDlp: () => Promise<{ ok: boolean; version?: string; messageUz: string }>;
    onProgress: (cb: (event: BinaryProgressEvent) => void) => () => void;
  };
  video: {
    inspectUrl: (url: string) => Promise<{ ok: true; data: InspectResult } | { ok: false; errorUz: string; errorRaw?: string }>;
    startQueue: (items: DownloadStartRequest[]) => Promise<{ ok: boolean }>;
    cancelItem: (queueId: string) => Promise<void>;
    cancelAll: () => Promise<void>;
    onProgress: (cb: (event: DownloadProgressEvent) => void) => () => void;
  };
  settings: {
    get: () => Promise<AppConfig>;
    set: (partial: Partial<AppConfig>) => Promise<AppConfig>;
    pickFolder: () => Promise<string | null>;
    openFolder: (folderPath: string) => Promise<void>;
    showInFolder: (filePath: string) => Promise<void>;
  };
  system: {
    getIsDark: () => Promise<boolean>;
    onThemeChange: (cb: (isDark: boolean) => void) => () => void;
    openExternal: (url: string) => Promise<void>;
    readClipboard: () => Promise<string>;
    getAppVersion: () => Promise<string>;
  };
}
