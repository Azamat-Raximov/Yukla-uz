import { useEffect, useRef, useState } from 'react';
import { Captions, Download, Folder, Square, Trash2 } from 'lucide-react';
import type {
  AudioFormat,
  DownloadFormatSelection,
  DownloadMode,
  SubtitleFormat,
  SubtitleOptions,
  VideoQuality,
} from '../types';
import {
  AUDIO_FORMAT_OPTIONS,
  MODE_OPTIONS,
  VIDEO_QUALITY_OPTIONS,
} from '../utils/format';

interface BottomBarProps {
  queuedCount: number;
  activeCount: number;
  activePercent: number;
  doneCount: number;
  totalCount: number;
  downloadDir: string;
  format: DownloadFormatSelection;
  subtitles: SubtitleOptions;
  onPickFolder: () => void;
  onChangeFormat: (next: DownloadFormatSelection) => void;
  onChangeSubtitles: (next: SubtitleOptions) => void;
  onClearQueue: () => void;
  onStartDownload: () => void;
  onStopAll: () => void;
}

const SUBTITLE_FORMATS: Array<{ value: SubtitleFormat; label: string }> = [
  { value: 'srt', label: 'SRT (.srt)' },
  { value: 'vtt', label: 'VTT (.vtt)' },
  { value: 'ass', label: 'ASS (.ass)' },
  { value: 'lrc', label: 'LRC (.lrc)' },
];

const SUBTITLE_LANGS = [
  { value: 'auto', label: 'Avtomatik (videoning asl tilida)' },
  { value: 'en', label: 'Inglizcha (en)' },
  { value: 'uz', label: "O'zbekcha (uz)" },
  { value: 'ru', label: 'Ruscha (ru)' },
  { value: 'all', label: 'Barcha muallif subtitrlari' },
];

export function BottomBar({
  queuedCount,
  activeCount,
  activePercent,
  doneCount,
  totalCount,
  downloadDir,
  format,
  subtitles,
  onPickFolder,
  onChangeFormat,
  onChangeSubtitles,
  onClearQueue,
  onStartDownload,
  onStopAll,
}: BottomBarProps) {
  const [subMenuOpen, setSubMenuOpen] = useState(false);
  const subRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (subRef.current && !subRef.current.contains(e.target as Node)) {
        setSubMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const statusBanner = (() => {
    if (activeCount > 0) {
      return `Yuklab olinmoqda: ${activePercent}% · ${activeCount} ta video jarayonda...`;
    }
    if (queuedCount > 0) {
      return `Yuklab olishga tayyor! Navbatda ${queuedCount} ta video.`;
    }
    if (doneCount > 0 && totalCount === doneCount) {
      return `Barcha videolar (${doneCount} ta) muvaffaqiyatli yuklab olindi!`;
    }
    return "Yuklab olishga tayyor! Navbatda 0 ta video.";
  })();

  const isRunning = activeCount > 0;

  return (
    <footer
      className="w-full px-5 pt-3 pb-4 border-t shrink-0"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="max-w-5xl mx-auto space-y-3">
        {/* Status pill bar */}
        <div
          className="w-full rounded-full py-1.5 px-4 text-center text-xs font-medium border"
          style={{
            backgroundColor:
              doneCount > 0 && totalCount === doneCount && activeCount === 0
                ? 'var(--status-success-soft)'
                : 'var(--brand-red-soft)',
            borderColor:
              doneCount > 0 && totalCount === doneCount && activeCount === 0
                ? 'transparent'
                : 'var(--brand-red-border)',
            color:
              doneCount > 0 && totalCount === doneCount && activeCount === 0
                ? 'var(--status-success)'
                : 'var(--brand-red)',
          }}
        >
          {statusBanner}
        </div>

        {/* Bottom controls row */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Left: Folder + Subtitles (no Auth key icon!) */}
          <div className="flex items-center gap-2">
            <div
              className="inline-flex items-center rounded-full border overflow-visible"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-strong)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <button
                type="button"
                onClick={onPickFolder}
                title={`Yuklash papkasi: ${downloadDir}`}
                className="px-3.5 py-2 inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer rounded-l-full transition-colors whitespace-nowrap"
                style={{ color: 'var(--text-primary)' }}
              >
                <Folder className="h-4 w-4 shrink-0" style={{ color: 'var(--brand-red)' }} />
                <span>Yuklash papkasi</span>
              </button>

              <div className="h-5 w-px" style={{ backgroundColor: 'var(--border-subtle)' }} />

              <div className="relative" ref={subRef}>
                <button
                  type="button"
                  onClick={() => setSubMenuOpen((o) => !o)}
                  title="Subtitr sozlamalari"
                  className="px-3.5 py-2 inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer rounded-r-full transition-colors relative"
                  style={{
                    color: subtitles.enabled ? 'var(--brand-red)' : 'var(--text-primary)',
                  }}
                >
                  <Captions className="h-4 w-4" />
                  <span className="hidden sm:inline">
                    {subtitles.enabled ? `Subtitr (${subtitles.format.toUpperCase()})` : 'Subtitr'}
                  </span>
                  {subtitles.enabled && (
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: 'var(--brand-red)' }}
                    />
                  )}
                </button>

                {subMenuOpen && (
                  <div
                    className="absolute bottom-12 left-0 w-72 rounded-2xl border p-4 z-40 space-y-3"
                    style={{
                      backgroundColor: 'var(--bg-app)',
                      borderColor: 'var(--border-subtle)',
                      boxShadow: 'var(--shadow-md)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                        Subtitrlarni yuklab olish
                      </span>
                      <input
                        type="checkbox"
                        checked={subtitles.enabled}
                        onChange={(e) =>
                          onChangeSubtitles({ ...subtitles, enabled: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#e5252a] cursor-pointer"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-medium block" style={{ color: 'var(--text-secondary)' }}>
                        Subtitr formati
                      </label>
                      <select
                        value={subtitles.format}
                        disabled={!subtitles.enabled}
                        onChange={(e) =>
                          onChangeSubtitles({
                            ...subtitles,
                            format: e.target.value as SubtitleFormat,
                          })
                        }
                        className="w-full rounded-xl px-3 py-1.5 text-xs border outline-none disabled:opacity-50"
                        style={{
                          backgroundColor: 'var(--bg-input)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {SUBTITLE_FORMATS.map((f) => (
                          <option key={f.value} value={f.value}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-medium block" style={{ color: 'var(--text-secondary)' }}>
                        Subtitr tili
                      </label>
                      <select
                        value={subtitles.language}
                        disabled={!subtitles.enabled}
                        onChange={(e) =>
                          onChangeSubtitles({ ...subtitles, language: e.target.value })
                        }
                        className="w-full rounded-xl px-3 py-1.5 text-xs border outline-none disabled:opacity-50"
                        style={{
                          backgroundColor: 'var(--bg-input)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {SUBTITLE_LANGS.map((l) => (
                          <option key={l.value} value={l.value}>
                            {l.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <label className="flex items-center gap-2 text-xs cursor-pointer pt-0.5">
                      <input
                        type="checkbox"
                        disabled={!subtitles.enabled}
                        checked={subtitles.embedInVideo}
                        onChange={(e) =>
                          onChangeSubtitles({ ...subtitles, embedInVideo: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#e5252a] cursor-pointer disabled:opacity-50"
                      />
                      <span style={{ color: 'var(--text-secondary)' }}>
                        Subtitrni video ichiga joylashtirish
                      </span>
                    </label>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Center: Mode + Quality/Format dropdowns */}
          <div className="flex items-center gap-2 flex-1 justify-center min-w-[260px]">
            <select
              value={format.mode}
              onChange={(e) =>
                onChangeFormat({ ...format, mode: e.target.value as DownloadMode })
              }
              aria-label="Yuklab olish turi"
              className="rounded-full px-3.5 py-2 text-xs font-semibold border outline-none cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--brand-red)',
                color: 'var(--text-primary)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              {MODE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            {format.mode === 'audio_only' ? (
              <select
                value={format.audioFormat}
                onChange={(e) =>
                  onChangeFormat({ ...format, audioFormat: e.target.value as AudioFormat })
                }
                aria-label="Audio formati"
                className="rounded-full px-3.5 py-2 text-xs font-medium border outline-none cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                {AUDIO_FORMAT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ) : (
              <select
                value={format.videoQuality}
                onChange={(e) =>
                  onChangeFormat({
                    ...format,
                    videoQuality: e.target.value as VideoQuality,
                    videoContainer: 'mp4',
                  })
                }
                aria-label="Video sifati"
                className="rounded-full px-3.5 py-2 text-xs font-medium border outline-none cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                {VIDEO_QUALITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Right: Clear + Download / Stop */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClearQueue}
              disabled={totalCount === 0 || isRunning}
              title="Navbatni tozalash"
              className="h-9 w-9 rounded-full border flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-secondary)',
              }}
            >
              <Trash2 className="h-4 w-4" />
            </button>

            {isRunning ? (
              <button
                type="button"
                onClick={onStopAll}
                className="px-5 py-2 rounded-full text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                style={{ backgroundColor: 'var(--brand-red-hover)' }}
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                To'xtatish
              </button>
            ) : (
              <button
                type="button"
                onClick={onStartDownload}
                disabled={queuedCount === 0}
                className="px-5 py-2 rounded-full text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shadow-sm transition-colors"
                style={{ backgroundColor: 'var(--brand-red)' }}
              >
                <Download className="h-4 w-4" />
                Yuklab olish
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
