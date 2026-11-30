import { useState } from 'react';
import {
  AlertCircle,
  Captions,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FolderOpen,
  ListVideo,
  Loader2,
  RotateCcw,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { QueueItem } from '../types';
import { describeFormatBadge, formatDuration } from '../utils/format';

interface QueueItemCardProps {
  item: QueueItem;
  onRemove: (queueId: string) => void;
  onCancel: (queueId: string) => void;
  onRetry: (queueId: string) => void;
  onShowInFolder: (filePath: string) => void;
}

export function QueueItemCard({
  item,
  onRemove,
  onCancel,
  onRetry,
  onShowInFolder,
}: QueueItemCardProps) {
  const [showRawError, setShowRawError] = useState(false);

  const isActive =
    item.status === 'downloading' || item.status === 'merging' || item.status === 'converting';
  const isDone = item.status === 'done';
  const isError = item.status === 'error';

  const statusText = (() => {
    switch (item.status) {
      case 'queued':
        return 'Navbatda';
      case 'downloading':
        return 'Yuklanmoqda';
      case 'merging':
        return 'Video va ovoz birlashtirilmoqda...';
      case 'converting':
        return 'Formatga o\'tkazilmoqda...';
      case 'done':
        return 'Yuklab olindi';
      case 'canceled':
        return 'Bekor qilindi';
      case 'error':
        return 'Xatolik';
    }
  })();

  return (
    <div
      className="rounded-2xl border p-3.5 transition-all"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: isError ? 'var(--brand-red-border)' : 'var(--border-subtle)',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      <div className="flex items-start gap-3.5">
        {/* Thumbnail */}
        <div className="relative h-16 w-28 rounded-xl overflow-hidden shrink-0 bg-black/15">
          {item.thumbnail ? (
            <img
              src={item.thumbnail}
              alt=""
              className="h-full w-full object-cover"
              draggable={false}
            />
          ) : (
            <div
              className="h-full w-full flex items-center justify-center text-xs font-bold"
              style={{ color: 'var(--text-muted)' }}
            >
              VIDEO
            </div>
          )}
          {item.durationSec && (
            <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-medium tabular-nums">
              {formatDuration(item.durationSec)}
            </span>
          )}
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3
                className="text-sm font-semibold truncate"
                style={{ color: 'var(--text-primary)' }}
                title={item.title}
              >
                {item.title}
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                {item.channel && (
                  <span className="truncate max-w-[180px]" style={{ color: 'var(--text-secondary)' }}>
                    {item.channel}
                  </span>
                )}
                <span
                  className="px-2 py-0.5 rounded-full font-medium"
                  style={{
                    backgroundColor: 'var(--brand-red-soft)',
                    color: 'var(--brand-red)',
                  }}
                >
                  {describeFormatBadge(item.format)}
                </span>
                {item.subtitles.enabled && item.format.mode !== 'audio_only' && (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium border"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <Captions className="h-3 w-3" />
                    {item.subtitles.format.toUpperCase()}
                  </span>
                )}
                {item.playlistTitle && (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border truncate max-w-[180px]"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                    title={item.playlistTitle}
                  >
                    <ListVideo className="h-3 w-3 shrink-0" />
                    <span className="truncate">{item.playlistTitle}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-1 shrink-0">
              {isDone && item.outputPath && (
                <button
                  type="button"
                  onClick={() => onShowInFolder(item.outputPath!)}
                  title="Faylni papkada ko'rsatish"
                  className="px-2.5 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 border cursor-pointer transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <FolderOpen className="h-3.5 w-3.5" style={{ color: 'var(--brand-red)' }} />
                  <span>Papkani ochish</span>
                </button>
              )}

              {(isError || item.status === 'canceled') && (
                <button
                  type="button"
                  onClick={() => onRetry(item.queueId)}
                  title="Qayta urinish"
                  className="p-1.5 rounded-full cursor-pointer transition-colors"
                  style={{ color: 'var(--brand-red)' }}
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}

              {isActive ? (
                <button
                  type="button"
                  onClick={() => onCancel(item.queueId)}
                  title="Bekor qilish"
                  className="p-1.5 rounded-full cursor-pointer transition-colors"
                  style={{ color: 'var(--brand-red)' }}
                >
                  <XCircle className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onRemove(item.queueId)}
                  title="Navbatdan o'chirish"
                  className="p-1.5 rounded-full cursor-pointer transition-colors"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Progress & Status Row */}
          <div className="mt-2.5">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span
                className="inline-flex items-center gap-1.5 font-medium"
                style={{
                  color: isDone
                    ? 'var(--status-success)'
                    : isError
                      ? 'var(--brand-red)'
                      : isActive
                        ? 'var(--brand-red)'
                        : 'var(--text-secondary)',
                }}
              >
                {isActive && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {isDone && <CheckCircle2 className="h-3.5 w-3.5" />}
                {isError && <AlertCircle className="h-3.5 w-3.5" />}
                <span>{statusText}</span>
                {isActive && (
                  <span
                    className="ml-1 px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums"
                    style={{
                      backgroundColor: 'var(--brand-red-soft)',
                      color: 'var(--brand-red)',
                    }}
                  >
                    {item.percent.toFixed(1)}%
                  </span>
                )}
              </span>

              <div className="flex items-center gap-2.5 text-[11px] tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                {item.totalSize && <span>{item.totalSize}</span>}
                {isActive && item.speed && <span>{item.speed}</span>}
                {isActive && item.eta && <span>Qoldi: {item.eta}</span>}
              </div>
            </div>

            {(isActive || isDone) && (
              <div
                className="h-2 w-full rounded-full overflow-hidden"
                style={{ backgroundColor: 'var(--border-subtle)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${isDone ? 100 : Math.max(2, item.percent)}%`,
                    backgroundColor: isDone ? 'var(--status-success)' : 'var(--brand-red)',
                  }}
                />
              </div>
            )}
          </div>

          {/* Friendly Uzbek Error Banner */}
          {isError && item.errorUz && (
            <div
              className="mt-2.5 rounded-xl px-3 py-2 text-xs border"
              style={{
                backgroundColor: 'var(--brand-red-soft)',
                borderColor: 'var(--brand-red-border)',
                color: 'var(--brand-red)',
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <span>{item.errorUz}</span>
                {item.errorRaw && (
                  <button
                    type="button"
                    onClick={() => setShowRawError((v) => !v)}
                    className="inline-flex items-center gap-0.5 text-[11px] underline shrink-0 cursor-pointer"
                  >
                    Tafsilotlar
                    {showRawError ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  </button>
                )}
              </div>
              {showRawError && item.errorRaw && (
                <pre
                  className="mt-2 p-2 rounded-lg text-[10px] overflow-x-auto whitespace-pre-wrap break-all select-text"
                  style={{
                    backgroundColor: 'var(--bg-app)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {item.errorRaw}
                </pre>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
