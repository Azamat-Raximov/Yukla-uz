import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import type { AppConfig } from '../shared/types';

function getConfigDir(): string {
  return path.join(app.getPath('appData'), 'YuklaUz');
}

function getConfigPath(): string {
  return path.join(getConfigDir(), 'config.json');
}

export function getDefaultConfig(): AppConfig {
  const defaultDownloadDir = path.join(app.getPath('downloads'), 'Yukla Uz');
  return {
    setupCompleted: false,
    welcomeShown: false,
    downloadDir: defaultDownloadDir,
    maxConcurrent: 2,
    embedThumbnail: true,
    createPlaylistSubfolder: true,
    subtitles: {
      enabled: false,
      format: 'srt',
      language: 'auto',
      embedInVideo: false,
    },
    defaultFormat: {
      mode: 'video_audio',
      videoQuality: '1080',
      videoContainer: 'mp4',
      audioFormat: 'mp3',
    },
  };
}

export function loadConfig(): AppConfig {
  const defaults = getDefaultConfig();
  const cfgPath = getConfigPath();
  try {
    if (!fs.existsSync(cfgPath)) {
      saveConfig(defaults);
      return defaults;
    }
    const raw = fs.readFileSync(cfgPath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<AppConfig>;
    const mergedSubs = {
      ...defaults.subtitles,
      ...(parsed.subtitles ?? {}),
    };
    // Migrate old default 'uz,ru,en' to 'auto' to avoid YouTube auto-translation HTTP 429
    if (mergedSubs.language === 'uz,ru,en') {
      mergedSubs.language = 'auto';
    }
    return {
      ...defaults,
      ...parsed,
      subtitles: mergedSubs,
      defaultFormat: {
        ...defaults.defaultFormat,
        ...(parsed.defaultFormat ?? {}),
      },
    };
  } catch {
    return defaults;
  }
}

export function saveConfig(config: AppConfig): AppConfig {
  const dir = getConfigDir();
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(getConfigPath(), JSON.stringify(config, null, 2), 'utf-8');
  return config;
}

export function updateConfig(partial: Partial<AppConfig>): AppConfig {
  const current = loadConfig();
  const next: AppConfig = {
    ...current,
    ...partial,
    subtitles: {
      ...current.subtitles,
      ...(partial.subtitles ?? {}),
    },
    defaultFormat: {
      ...current.defaultFormat,
      ...(partial.defaultFormat ?? {}),
    },
  };
  return saveConfig(next);
}
