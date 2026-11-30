import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type {
  AppConfig,
  BinaryStatusItem,
  DownloadFormatSelection,
  DownloadStartRequest,
  PlaylistEntry,
  PlaylistInfo,
  QueueItem,
  SubtitleOptions,
} from './types';
import { BottomBar } from './components/BottomBar';
import { BrandLogo } from './components/BrandLogo';
import { FirstRunSetup } from './components/FirstRunSetup';
import { PlaylistModal } from './components/PlaylistModal';
import { QueueView } from './components/QueueView';
import { SettingsView } from './components/SettingsView';
import { TopBar } from './components/TopBar';
import { WelcomeCapabilities } from './components/WelcomeCapabilities';

type AppScreen = 'loading' | 'setup' | 'welcome' | 'main' | 'settings';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('loading');
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [binaryItems, setBinaryItems] = useState<BinaryStatusItem[]>([]);

  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [isInspecting, setIsInspecting] = useState(false);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [pendingPlaylist, setPendingPlaylist] = useState<PlaylistInfo | null>(null);

  // Sync Windows system dark/light appearance automatically
  useEffect(() => {
    const applyTheme = (isDark: boolean) => {
      document.documentElement.classList.toggle('dark', isDark);
    };

    window.yuklaUz.system.getIsDark().then(applyTheme);
    const unsubTheme = window.yuklaUz.system.onThemeChange(applyTheme);
    return unsubTheme;
  }, []);

  // Bootstrap config & binaries check
  useEffect(() => {
    let active = true;
    (async () => {
      const [cfg, binCheck] = await Promise.all([
        window.yuklaUz.settings.get(),
        window.yuklaUz.binaries.check(),
      ]);
      if (!active) return;

      setConfig(cfg);
      setBinaryItems(binCheck.visible);

      if (!binCheck.allInstalled) {
        setScreen('setup');
      } else {
        // Seamless detection: all required binaries already exist on the laptop
        if (!cfg.setupCompleted) {
          const updated = await window.yuklaUz.settings.set({ setupCompleted: true });
          if (!active) return;
          setConfig(updated);
        }
        setScreen(cfg.welcomeShown ? 'main' : 'welcome');
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  // Listen to download progress events from main process
  useEffect(() => {
    const unsub = window.yuklaUz.video.onProgress((ev) => {
      setQueue((prev) =>
        prev.map((item) =>
          item.queueId === ev.queueId
            ? {
                ...item,
                status: ev.status,
                percent: ev.percent,
                speed: ev.speed,
                eta: ev.eta,
                totalSize: ev.totalSize || item.totalSize,
                outputPath: ev.outputPath ?? item.outputPath,
                errorUz: ev.errorUz,
                errorRaw: ev.errorRaw,
              }
            : item,
        ),
      );
    });
    return unsub;
  }, []);

  const handleUpdateConfig = useCallback(async (partial: Partial<AppConfig>) => {
    const updated = await window.yuklaUz.settings.set(partial);
    setConfig(updated);
  }, []);

  const handleSetupComplete = async () => {
    const updated = await window.yuklaUz.settings.set({ setupCompleted: true });
    setConfig(updated);
    if (!updated.welcomeShown) {
      setScreen('welcome');
    } else {
      setScreen('main');
    }
  };

  const handleWelcomeStart = async () => {
    const updated = await window.yuklaUz.settings.set({ welcomeShown: true });
    setConfig(updated);
    setScreen('main');
  };

  const handleAddUrl = async (url: string): Promise<boolean> => {
    if (!config) return false;
    setIsInspecting(true);
    setInspectError(null);

    const res = await window.yuklaUz.video.inspectUrl(url);
    setIsInspecting(false);

    if (!res.ok) {
      setInspectError(res.errorUz);
      return false;
    }

    if (res.data.kind === 'playlist') {
      setPendingPlaylist(res.data.playlist);
      return true;
    }

    const v = res.data.video;
    const newItem: QueueItem = {
      queueId: `${v.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      videoId: v.id,
      url: v.url,
      title: v.title,
      channel: v.channel,
      durationSec: v.durationSec,
      thumbnail: v.thumbnail,
      manualSubLangs: v.manualSubLangs,
      autoOrigSubLang: v.autoOrigSubLang,
      autoOrigSubLangs: v.autoOrigSubLangs,
      format: { ...config.defaultFormat },
      subtitles: { ...config.subtitles },
      status: 'queued',
      percent: 0,
      speed: '',
      eta: '',
      totalSize: '',
    };

    setQueue((prev) => [...prev, newItem]);
    return true;
  };

  const handleConfirmPlaylist = (
    selectedEntries: PlaylistEntry[],
    chosenFormat: DownloadFormatSelection,
  ) => {
    if (!config || !pendingPlaylist) return;

    const now = Date.now();
    const newItems: QueueItem[] = selectedEntries.map((entry, idx) => ({
      queueId: `${entry.id}-${now}-${idx}`,
      videoId: entry.id,
      url: entry.url,
      title: entry.title,
      channel: entry.channel || pendingPlaylist.channel,
      durationSec: entry.durationSec,
      thumbnail: entry.thumbnail,
      playlistTitle: pendingPlaylist.title,
      format: { ...chosenFormat },
      subtitles: { ...config.subtitles },
      status: 'queued',
      percent: 0,
      speed: '',
      eta: '',
      totalSize: '',
    }));

    setQueue((prev) => [...prev, ...newItems]);
    setPendingPlaylist(null);
  };

  const handleChangeFormat = async (next: DownloadFormatSelection) => {
    setConfig((prev) => (prev ? { ...prev, defaultFormat: next } : prev));
    // Immediately update any currently queued (not yet started) single items to match the bottom bar selection
    setQueue((prev) =>
      prev.map((item) =>
        item.status === 'queued' && !item.playlistTitle ? { ...item, format: { ...next } } : item,
      ),
    );
    await handleUpdateConfig({ defaultFormat: next });
  };

  const handleChangeSubtitles = async (next: SubtitleOptions) => {
    setConfig((prev) => (prev ? { ...prev, subtitles: next } : prev));
    setQueue((prev) =>
      prev.map((item) =>
        item.status === 'queued' ? { ...item, subtitles: { ...next } } : item,
      ),
    );
    await handleUpdateConfig({ subtitles: next });
  };

  const handlePickFolder = async () => {
    const picked = await window.yuklaUz.settings.pickFolder();
    if (picked) {
      setConfig((prev) => (prev ? { ...prev, downloadDir: picked } : prev));
    }
  };

  const buildRequest = (item: QueueItem, cfg: AppConfig): DownloadStartRequest => ({
    queueId: item.queueId,
    url: item.url,
    title: item.title,
    playlistTitle: item.playlistTitle,
    manualSubLangs: item.manualSubLangs,
    autoOrigSubLang: item.autoOrigSubLang,
    autoOrigSubLangs: item.autoOrigSubLangs,
    format: item.format,
    subtitles: item.subtitles,
    downloadDir: cfg.downloadDir,
    embedThumbnail: cfg.embedThumbnail,
    createPlaylistSubfolder: cfg.createPlaylistSubfolder,
  });

  const handleStartDownload = async () => {
    if (!config) return;
    const toStart = queue.filter((i) => i.status === 'queued');
    if (toStart.length === 0) return;

    try {
      await window.yuklaUz.video.startQueue(toStart.map((i) => buildRequest(i, config)));
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      const startIds = new Set(toStart.map((i) => i.queueId));
      setQueue((prev) =>
        prev.map((i) =>
          startIds.has(i.queueId)
            ? {
                ...i,
                status: 'error',
                errorUz: "Yuklab olishni boshlashda xatolik yuz berdi. Yuklash papkasini tekshiring.",
                errorRaw: raw,
              }
            : i,
        ),
      );
    }
  };

  const handleRetryItem = async (queueId: string) => {
    if (!config) return;
    const target = queue.find((i) => i.queueId === queueId);
    if (!target) return;

    setQueue((prev) =>
      prev.map((i) =>
        i.queueId === queueId
          ? { ...i, status: 'queued', percent: 0, errorUz: undefined, errorRaw: undefined }
          : i,
      ),
    );
    await window.yuklaUz.video.startQueue([buildRequest(target, config)]);
  };

  const handleCancelItem = async (queueId: string) => {
    await window.yuklaUz.video.cancelItem(queueId);
  };

  const handleStopAll = async () => {
    await window.yuklaUz.video.cancelAll();
  };

  const handleRemoveItem = (queueId: string) => {
    setQueue((prev) => prev.filter((i) => i.queueId !== queueId));
  };

  const handleClearQueue = () => {
    setQueue((prev) =>
      prev.filter(
        (i) => i.status === 'downloading' || i.status === 'merging' || i.status === 'converting',
      ),
    );
  };

  if (screen === 'loading' || !config) {
    return (
      <div
        className="h-full w-full flex flex-col items-center justify-center gap-4 p-6"
        style={{ backgroundColor: 'var(--bg-app)' }}
      >
        <BrandLogo size="md" />
        <div className="inline-flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
          <Loader2 className="h-4 w-4 animate-spin" style={{ color: 'var(--brand-red)' }} />
          <span>Kompyuterdagi kerakli komponentlar tekshirilmoqda...</span>
        </div>
      </div>
    );
  }

  if (screen === 'setup') {
    return <FirstRunSetup initialItems={binaryItems} onComplete={handleSetupComplete} />;
  }

  if (screen === 'welcome') {
    return <WelcomeCapabilities onStart={handleWelcomeStart} />;
  }

  if (screen === 'settings') {
    return (
      <SettingsView
        config={config}
        onUpdateConfig={handleUpdateConfig}
        onPickFolder={handlePickFolder}
        onBack={() => setScreen('main')}
      />
    );
  }

  const queuedCount = queue.filter((i) => i.status === 'queued').length;
  const activeItems = queue.filter(
    (i) => i.status === 'downloading' || i.status === 'merging' || i.status === 'converting',
  );
  const activeCount = activeItems.length;
  const activePercent =
    activeCount > 0
      ? Math.round(activeItems.reduce((sum, i) => sum + i.percent, 0) / activeCount)
      : 0;
  const doneCount = queue.filter((i) => i.status === 'done').length;

  return (
    <div className="h-full w-full flex flex-col" style={{ backgroundColor: 'var(--bg-app)' }}>
      <TopBar
        isInspecting={isInspecting}
        inspectError={inspectError}
        onDismissError={() => setInspectError(null)}
        onAddUrl={handleAddUrl}
        onOpenSettings={() => setScreen('settings')}
      />

      <QueueView
        items={queue}
        onRemove={handleRemoveItem}
        onCancel={handleCancelItem}
        onRetry={handleRetryItem}
        onShowInFolder={(filePath) => window.yuklaUz.settings.showInFolder(filePath)}
      />

      <BottomBar
        queuedCount={queuedCount}
        activeCount={activeCount}
        activePercent={activePercent}
        doneCount={doneCount}
        totalCount={queue.length}
        downloadDir={config.downloadDir}
        format={config.defaultFormat}
        subtitles={config.subtitles}
        onPickFolder={handlePickFolder}
        onChangeFormat={handleChangeFormat}
        onChangeSubtitles={handleChangeSubtitles}
        onClearQueue={handleClearQueue}
        onStartDownload={handleStartDownload}
        onStopAll={handleStopAll}
      />

      {pendingPlaylist && (
        <PlaylistModal
          playlist={pendingPlaylist}
          initialFormat={config.defaultFormat}
          onCancel={() => setPendingPlaylist(null)}
          onConfirm={handleConfirmPlaylist}
        />
      )}
    </div>
  );
}
