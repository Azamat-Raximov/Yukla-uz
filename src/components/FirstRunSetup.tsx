import { useEffect, useState } from 'react';
import { CheckCircle2, Download, AlertCircle, Loader2, Cpu, Film, Terminal } from 'lucide-react';
import type { BinaryProgressEvent, BinaryStatusItem, VisibleBinaryId } from '../types';
import { formatBytes } from '../utils/format';
import { BrandLogo } from './BrandLogo';

interface FirstRunSetupProps {
  initialItems: BinaryStatusItem[];
  onComplete: () => void;
}

type ProgressMap = Record<VisibleBinaryId, BinaryProgressEvent>;

const ICON_MAP: Record<VisibleBinaryId, typeof Terminal> = {
  'yt-dlp': Terminal,
  ffmpeg: Film,
  deno: Cpu,
};

export function FirstRunSetup({ initialItems, onComplete }: FirstRunSetupProps) {
  const [installing, setInstalling] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [progress, setProgress] = useState<ProgressMap>(() => {
    const map = {} as ProgressMap;
    for (const item of initialItems) {
      map[item.id] = {
        id: item.id,
        stage: item.installed ? 'done' : 'pending',
        percent: item.installed ? 100 : 0,
        receivedBytes: 0,
        totalBytes: 0,
      };
    }
    return map;
  });

  useEffect(() => {
    const unsub = window.yuklaUz.binaries.onProgress((ev) => {
      setProgress((prev) => ({ ...prev, [ev.id]: ev }));
    });
    return unsub;
  }, []);

  const someAlreadyFound = initialItems.some((item) => item.installed);

  const handleInstall = async () => {
    setInstalling(true);
    setGlobalError(null);
    const res = await window.yuklaUz.binaries.installAll();
    setInstalling(false);
    if (res.ok) {
      onComplete();
    } else {
      setGlobalError(res.errorUz || "Komponentlarni yuklab olishda xatolik yuz berdi.");
    }
  };

  return (
    <div
      className="h-full w-full flex flex-col items-center justify-center p-6 overflow-y-auto"
      style={{ backgroundColor: 'var(--bg-app)' }}
    >
      <div className="w-full max-w-xl flex flex-col items-center">
        <BrandLogo size="md" />

        <h1 className="mt-5 text-2xl font-bold text-center" style={{ color: 'var(--text-primary)' }}>
          Kerakli komponentlarni yuklab olish
        </h1>
        <p className="mt-2 text-sm text-center max-w-md" style={{ color: 'var(--text-secondary)' }}>
          {someAlreadyFound
            ? "Ba'zi komponentlar kompyuteringizda topildi. Faqat yetishmayotganlari bir marta yuklab olinadi."
            : "Yukla Uz to'g'ri ishlashi uchun quyidagi kerakli dasturlar faqat bir marta avtomatik yuklab olinadi."}
        </p>

        <div className="mt-6 w-full space-y-3">
          {initialItems.map((item) => {
            const state = progress[item.id];
            const Icon = ICON_MAP[item.id];
            const isDone = state?.stage === 'done';
            const isActive = state?.stage === 'downloading' || state?.stage === 'extracting';
            const isError = state?.stage === 'error';

            return (
              <div
                key={item.id}
                className="rounded-2xl p-4 border transition-colors"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: isError
                    ? 'var(--brand-red)'
                    : isActive
                      ? 'var(--brand-red-border)'
                      : 'var(--border-subtle)',
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        backgroundColor: isDone ? 'var(--status-success-soft)' : 'var(--brand-red-soft)',
                        color: isDone ? 'var(--status-success)' : 'var(--brand-red)',
                      }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>
                          {item.displayName}
                        </span>
                        {isDone && (
                          <span
                            className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full"
                            style={{
                              backgroundColor: 'var(--status-success-soft)',
                              color: 'var(--status-success)',
                            }}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {item.source === 'system' ? 'Kompyuterda topildi' : 'Tayyor'}
                          </span>
                        )}
                        {isActive && (
                          <span
                            className="inline-flex items-center gap-1 text-xs font-medium"
                            style={{ color: 'var(--brand-red)' }}
                          >
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            {state.stage === 'extracting'
                              ? 'Arxiv ochilmoqda...'
                              : state.totalBytes > 0
                                ? `${formatBytes(state.receivedBytes)} / ${formatBytes(state.totalBytes)}`
                                : 'Yuklanmoqda...'}
                          </span>
                        )}
                      </div>

                      {/* Uzbek explanation right below each component */}
                      <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {item.reasonUz}
                      </p>
                    </div>
                  </div>

                  {isActive && (
                    <span className="text-xs font-semibold tabular-nums shrink-0" style={{ color: 'var(--brand-red)' }}>
                      {state.percent}%
                    </span>
                  )}
                </div>

                {(isActive || isDone) && (
                  <div
                    className="mt-3 h-1.5 w-full rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--border-subtle)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-150"
                      style={{
                        width: `${state.percent}%`,
                        backgroundColor: isDone ? 'var(--status-success)' : 'var(--brand-red)',
                      }}
                    />
                  </div>
                )}

                {isError && state.errorUz && (
                  <p className="mt-2 text-xs flex items-center gap-1.5" style={{ color: 'var(--brand-red)' }}>
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {state.errorUz}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {globalError && (
          <div
            className="mt-4 w-full rounded-xl px-4 py-3 text-xs flex items-center gap-2 border"
            style={{
              backgroundColor: 'var(--brand-red-soft)',
              borderColor: 'var(--brand-red-border)',
              color: 'var(--brand-red)',
            }}
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{globalError}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleInstall}
          disabled={installing}
          className="mt-6 w-full py-3.5 px-6 rounded-full font-semibold text-white text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed shadow-sm"
          style={{ backgroundColor: 'var(--brand-red)' }}
        >
          {installing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Yuklab olinmoqda, biroz kuting...
            </>
          ) : (
            <>
              <Download className="h-4 w-4" />
              {globalError
                ? 'Qayta urinish'
                : someAlreadyFound
                  ? 'Yetishmayotgan komponentlarni yuklab olish'
                  : 'Komponentlarni yuklab olish'}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
