import { useMemo, useState } from 'react';
import { CheckSquare, ListVideo, Search, Square, X } from 'lucide-react';
import type {
  AudioFormat,
  DownloadFormatSelection,
  DownloadMode,
  PlaylistEntry,
  PlaylistInfo,
  VideoQuality,
} from '../types';
import {
  AUDIO_FORMAT_OPTIONS,
  MODE_OPTIONS,
  VIDEO_QUALITY_OPTIONS,
  formatDuration,
} from '../utils/format';

interface PlaylistModalProps {
  playlist: PlaylistInfo;
  initialFormat: DownloadFormatSelection;
  onCancel: () => void;
  onConfirm: (selectedEntries: PlaylistEntry[], format: DownloadFormatSelection) => void;
}

export function PlaylistModal({
  playlist,
  initialFormat,
  onCancel,
  onConfirm,
}: PlaylistModalProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(playlist.entries.map((e) => e.id)),
  );
  const [query, setQuery] = useState('');
  const [format, setFormat] = useState<DownloadFormatSelection>(initialFormat);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return playlist.entries;
    return playlist.entries.filter(
      (e) => e.title.toLowerCase().includes(q) || String(e.index).includes(q),
    );
  }, [playlist.entries, query]);

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    setSelectedIds(new Set(playlist.entries.map((e) => e.id)));
  };

  const deselectAll = () => {
    setSelectedIds(new Set());
  };

  const selectedEntries = playlist.entries.filter((e) => selectedIds.has(e.id));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.55)' }}
    >
      <div
        className="w-full max-w-2xl max-h-[86vh] rounded-3xl border flex flex-col overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-app)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-md)',
        }}
      >
        {/* Header */}
        <div
          className="px-6 py-4 border-b flex items-start justify-between gap-3"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div
              className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--brand-red-soft)', color: 'var(--brand-red)' }}
            >
              <ListVideo className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                {playlist.title}
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Pleylist topildi · {playlist.count} ta video. Barchasini yoki kerakli videolarni tanlab, sifatini belgilang.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-full cursor-pointer transition-colors"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Yopish"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Quality & format picker */}
        <div
          className="px-6 py-3.5 border-b space-y-2.5"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Qaysi format va sifatda yuklab olishni xohlaysiz?
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={format.mode}
              onChange={(e) => setFormat((f) => ({ ...f, mode: e.target.value as DownloadMode }))}
              className="rounded-full px-3.5 py-2 text-xs font-medium border outline-none cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--brand-red)',
                color: 'var(--text-primary)',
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
                  setFormat((f) => ({ ...f, audioFormat: e.target.value as AudioFormat }))
                }
                className="rounded-full px-3.5 py-2 text-xs font-medium border outline-none cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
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
                  setFormat((f) => ({
                    ...f,
                    videoQuality: e.target.value as VideoQuality,
                    videoContainer: 'mp4',
                  }))
                }
                className="rounded-full px-3.5 py-2 text-xs font-medium border outline-none cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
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
        </div>

        {/* Toolbar: Select all / Deselect all + Search */}
        <div
          className="px-6 py-2.5 border-b flex items-center justify-between gap-3"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={selectAll}
              className="text-xs font-medium px-3 py-1.5 rounded-full border cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              Barchasini tanlash
            </button>
            <button
              type="button"
              onClick={deselectAll}
              className="text-xs font-medium px-3 py-1.5 rounded-full border cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-secondary)',
              }}
            >
              Bekor qilish
            </button>
          </div>

          <div
            className="flex items-center gap-1.5 rounded-full border px-3 py-1"
            style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-strong)' }}
          >
            <Search className="h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Video qidirish..."
              className="bg-transparent text-xs outline-none w-36"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>
        </div>

        {/* Entries List */}
        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-1.5">
          {filtered.map((entry) => {
            const checked = selectedIds.has(entry.id);
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => toggleOne(entry.id)}
                className="w-full flex items-center gap-3 p-2.5 rounded-2xl border text-left transition-colors cursor-pointer"
                style={{
                  backgroundColor: checked ? 'var(--brand-red-soft)' : 'var(--bg-surface)',
                  borderColor: checked ? 'var(--brand-red-border)' : 'var(--border-subtle)',
                }}
              >
                <div style={{ color: checked ? 'var(--brand-red)' : 'var(--text-muted)' }}>
                  {checked ? <CheckSquare className="h-5 w-5" /> : <Square className="h-5 w-5" />}
                </div>

                {entry.thumbnail ? (
                  <img
                    src={entry.thumbnail}
                    alt=""
                    className="h-11 w-20 rounded-lg object-cover shrink-0 bg-black/20"
                  />
                ) : (
                  <div
                    className="h-11 w-20 rounded-lg flex items-center justify-center shrink-0 text-xs font-semibold"
                    style={{ backgroundColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                  >
                    #{entry.index}
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                    {entry.index}. {entry.title}
                  </div>
                  <div className="text-[11px] mt-0.5 flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
                    {entry.channel && <span className="truncate">{entry.channel}</span>}
                    {entry.durationSec && <span>· {formatDuration(entry.durationSec)}</span>}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div
          className="px-6 py-4 border-t flex items-center justify-between gap-3"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Tanlangan: <strong style={{ color: 'var(--text-primary)' }}>{selectedEntries.length}</strong> / {playlist.count} ta video
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 rounded-full text-xs font-semibold border cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              Bekor qilish
            </button>
            <button
              type="button"
              disabled={selectedEntries.length === 0}
              onClick={() => onConfirm(selectedEntries, format)}
              className="px-5 py-2 rounded-full text-xs font-semibold text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ backgroundColor: 'var(--brand-red)' }}
            >
              Navbatga qo'shish ({selectedEntries.length} ta)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
