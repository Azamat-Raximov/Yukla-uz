import { useState, type FormEvent } from 'react';
import { ClipboardPaste, Loader2, Plus, Settings, AlertCircle, X } from 'lucide-react';

interface TopBarProps {
  isInspecting: boolean;
  inspectError: string | null;
  onDismissError: () => void;
  onAddUrl: (url: string) => Promise<boolean>;
  onOpenSettings: () => void;
}

export function TopBar({
  isInspecting,
  inspectError,
  onDismissError,
  onAddUrl,
  onOpenSettings,
}: TopBarProps) {
  const [url, setUrl] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed || isInspecting) return;
    const ok = await onAddUrl(trimmed);
    if (ok) {
      setUrl('');
    }
  };

  const handlePaste = async () => {
    try {
      const text = await window.yuklaUz.system.readClipboard();
      if (text?.trim()) {
        setUrl(text.trim());
        onDismissError();
      }
    } catch {
      // ignore clipboard error
    }
  };

  return (
    <header
      className="w-full px-5 pt-4 pb-3.5 border-b shrink-0"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="flex items-center gap-3 max-w-5xl mx-auto">
        <form
          onSubmit={handleSubmit}
          className="flex-1 flex items-center rounded-full border overflow-hidden transition-all focus-within:ring-2"
          style={{
            backgroundColor: 'var(--bg-input)',
            borderColor: 'var(--border-strong)',
            boxShadow: 'var(--shadow-sm)',
            // Focus ring tinted red
            ['--tw-ring-color' as string]: 'rgba(229, 37, 42, 0.28)',
          }}
        >
          <input
            type="text"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              if (inspectError) onDismissError();
            }}
            placeholder="Shu yerga YouTube video havolasini tashlang"
            aria-label="Shu yerga YouTube video havolasini tashlang"
            disabled={isInspecting}
            className="flex-1 bg-transparent px-5 py-2.5 text-sm outline-none placeholder:opacity-75"
            style={{ color: 'var(--text-primary)' }}
          />

          <button
            type="button"
            onClick={handlePaste}
            title="Buferdan joylash"
            disabled={isInspecting}
            className="p-2 mr-1 rounded-full transition-colors cursor-pointer hover:opacity-80"
            style={{ color: 'var(--text-secondary)' }}
          >
            <ClipboardPaste className="h-4 w-4" />
          </button>

          <button
            type="submit"
            disabled={isInspecting || !url.trim()}
            className="h-full px-5 py-2.5 text-sm font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed shrink-0"
            style={{ backgroundColor: 'var(--brand-red)' }}
          >
            {isInspecting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Tekshirilmoqda...</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                <span>Qo'shish</span>
              </>
            )}
          </button>
        </form>

        <button
          type="button"
          onClick={onOpenSettings}
          title="Sozlamalar"
          aria-label="Sozlamalar"
          className="h-10 w-10 rounded-full border flex items-center justify-center transition-colors cursor-pointer shrink-0"
          style={{
            backgroundColor: 'var(--bg-input)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-primary)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <Settings className="h-4.5 w-4.5" />
        </button>
      </div>

      {inspectError && (
        <div
          className="mt-2.5 max-w-5xl mx-auto rounded-xl px-3.5 py-2 text-xs flex items-center justify-between gap-2 border"
          style={{
            backgroundColor: 'var(--brand-red-soft)',
            borderColor: 'var(--brand-red-border)',
            color: 'var(--brand-red)',
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="truncate">{inspectError}</span>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            className="p-0.5 rounded hover:opacity-75 cursor-pointer shrink-0"
            aria-label="Yopish"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </header>
  );
}
