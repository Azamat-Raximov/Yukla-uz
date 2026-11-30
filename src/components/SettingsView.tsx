import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  FolderOpen,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import type { AppConfig, BinaryStatusItem, SubtitleFormat } from '../types';

interface SettingsViewProps {
  config: AppConfig;
  onUpdateConfig: (partial: Partial<AppConfig>) => Promise<void>;
  onPickFolder: () => Promise<void>;
  onBack: () => void;
}

type SettingsTab = 'downloads' | 'system' | 'about';

export function SettingsView({
  config,
  onUpdateConfig,
  onPickFolder,
  onBack,
}: SettingsViewProps) {
  const [tab, setTab] = useState<SettingsTab>('downloads');
  const [binaries, setBinaries] = useState<BinaryStatusItem[]>([]);
  const [updatingYtDlp, setUpdatingYtDlp] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [appVersion, setAppVersion] = useState('1.0.0');

  useEffect(() => {
    window.yuklaUz.binaries.check().then((res) => setBinaries(res.visible));
    window.yuklaUz.system.getAppVersion().then((v) => setAppVersion(v));
  }, []);

  const handleUpdateYtDlp = async () => {
    setUpdatingYtDlp(true);
    setUpdateMsg(null);
    const res = await window.yuklaUz.binaries.updateYtDlp();
    setUpdatingYtDlp(false);
    setUpdateMsg({ ok: res.ok, text: res.messageUz });
    const fresh = await window.yuklaUz.binaries.check();
    setBinaries(fresh.visible);
  };

  const tabs: Array<{ id: SettingsTab; label: string }> = [
    { id: 'downloads', label: 'Yuklab olish' },
    { id: 'system', label: 'Tizim' },
    { id: 'about', label: 'Dastur haqida' },
  ];

  return (
    <div className="h-full w-full flex flex-col" style={{ backgroundColor: 'var(--bg-app)' }}>
      {/* Top settings header matching clean pill-tab layout */}
      <header
        className="px-5 py-3.5 border-b flex items-center justify-between gap-4 shrink-0"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-1.5 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          style={{
            backgroundColor: 'var(--bg-input)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-primary)',
          }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Orqaga
        </button>

        <nav className="flex items-center gap-1.5">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className="px-4 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--brand-red-soft)' : 'transparent',
                  borderColor: active ? 'var(--brand-red)' : 'transparent',
                  color: active ? 'var(--brand-red)' : 'var(--text-secondary)',
                }}
              >
                {t.label}
              </button>
            );
          })}
        </nav>

        <div className="w-20" />
      </header>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-2xl mx-auto">
          {tab === 'downloads' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  Yuklab olish sozlamalari
                </h1>
                <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                  Fayllarni saqlash joyi, tezlik va subtitr parametrlarini boshqaring.
                </p>
              </div>

              {/* Output directory */}
              <div
                className="rounded-2xl border p-4 space-y-2.5"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Yuklab olish papkasi
                </div>
                <div className="flex items-center gap-2">
                  <div
                    className="flex-1 rounded-xl border px-3 py-2 text-xs truncate select-text"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                    title={config.downloadDir}
                  >
                    {config.downloadDir}
                  </div>
                  <button
                    type="button"
                    onClick={onPickFolder}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer shrink-0"
                    style={{ backgroundColor: 'var(--brand-red)' }}
                  >
                    O'zgartirish
                  </button>
                  <button
                    type="button"
                    onClick={() => window.yuklaUz.settings.openFolder(config.downloadDir)}
                    title="Papkani ochish"
                    className="p-2 rounded-xl border cursor-pointer shrink-0"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <FolderOpen className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Concurrency */}
              <div
                className="rounded-2xl border p-4 flex items-center justify-between gap-4"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                <div>
                  <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Bir vaqtda yuklanadigan videolar soni
                  </div>
                  <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    Ko'p video yuklaganda internet va kompyuter yuklamasini muvozanatlaydi.
                  </p>
                </div>
                <select
                  value={config.maxConcurrent}
                  onChange={(e) => onUpdateConfig({ maxConcurrent: Number(e.target.value) })}
                  className="rounded-xl px-3.5 py-2 text-xs font-semibold border outline-none cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} ta
                    </option>
                  ))}
                </select>
              </div>

              {/* Toggles */}
              <div
                className="rounded-2xl border divide-y"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <label className="p-4 flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Pleylist uchun alohida papka yaratish
                    </div>
                    <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      Pleylist videolari o'z nomi bilan alohida ichki papkaga tartibli saqlanadi.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.createPlaylistSubfolder}
                    onChange={(e) =>
                      onUpdateConfig({ createPlaylistSubfolder: e.target.checked })
                    }
                    className="h-4.5 w-4.5 accent-[#e5252a] cursor-pointer"
                  />
                </label>

                <label
                  className="p-4 flex items-center justify-between gap-4 cursor-pointer"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div>
                    <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Muqova rasmini faylga biriktirish
                    </div>
                    <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      Video va MP3 fayllarda YouTube muqova rasmi ko'rinib turadi.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.embedThumbnail}
                    onChange={(e) => onUpdateConfig({ embedThumbnail: e.target.checked })}
                    className="h-4.5 w-4.5 accent-[#e5252a] cursor-pointer"
                  />
                </label>

                <div
                  className="p-4 flex items-center justify-between gap-4"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div>
                    <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Standart subtitr formati
                    </div>
                    <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      Subtitr yoqilganda tanlanadigan asosiy fayl formati.
                    </p>
                  </div>
                  <select
                    value={config.subtitles.format}
                    onChange={(e) =>
                      onUpdateConfig({
                        subtitles: {
                          ...config.subtitles,
                          format: e.target.value as SubtitleFormat,
                        },
                      })
                    }
                    className="rounded-xl px-3.5 py-2 text-xs font-semibold border outline-none cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <option value="srt">SRT (.srt)</option>
                    <option value="vtt">VTT (.vtt)</option>
                    <option value="ass">ASS (.ass)</option>
                    <option value="lrc">LRC (.lrc)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {tab === 'system' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  Tizim va komponentlar
                </h1>
                <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                  Dastur Windows tizimining yorug' yoki qorong'u ko'rinishiga avtomatik moslashadi.
                </p>
              </div>

              <div className="space-y-3">
                {binaries.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-2xl border p-4 flex items-start justify-between gap-4"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                          {b.displayName}
                        </span>
                        {b.installed && (
                          <span
                            className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full"
                            style={{
                              backgroundColor: 'var(--status-success-soft)',
                              color: 'var(--status-success)',
                            }}
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            {b.source === 'system' ? 'Kompyuterda topildi' : "O'rnatilgan"}
                          </span>
                        )}
                      </div>
                      <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                        {b.reasonUz}
                      </p>
                    </div>
                    {b.version && (
                      <span
                        className="text-xs font-mono px-2.5 py-1 rounded-lg border shrink-0"
                        style={{
                          backgroundColor: 'var(--bg-input)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {b.version}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              <div
                className="rounded-2xl border p-4 flex items-center justify-between gap-4"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                <div>
                  <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    yt-dlp dvigatelini yangilash
                  </div>
                  <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    Agar YouTube yuklashda xatolik bersa, yt-dlp ni eng so'nggi versiyaga yangilang.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleUpdateYtDlp}
                  disabled={updatingYtDlp}
                  className="px-4 py-2 rounded-full text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
                  style={{ backgroundColor: 'var(--brand-red)' }}
                >
                  {updatingYtDlp ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  Yangilash
                </button>
              </div>

              {updateMsg && (
                <div
                  className="rounded-xl px-4 py-2.5 text-xs font-medium border"
                  style={{
                    backgroundColor: updateMsg.ok
                      ? 'var(--status-success-soft)'
                      : 'var(--brand-red-soft)',
                    borderColor: updateMsg.ok ? 'transparent' : 'var(--brand-red-border)',
                    color: updateMsg.ok ? 'var(--status-success)' : 'var(--brand-red)',
                  }}
                >
                  {updateMsg.text}
                </div>
              )}
            </div>
          )}

          {tab === 'about' && (
            <div className="max-w-lg mx-auto pt-4 space-y-6">
              <div className="flex items-center gap-3.5">
                <img
                  src="./icon.png"
                  alt="Yukla Uz"
                  className="h-12 w-12 rounded-xl object-cover shrink-0"
                  draggable={false}
                />
                <div>
                  <h1 className="text-lg font-bold leading-tight" style={{ color: 'var(--text-primary)' }}>
                    Yukla Uz
                  </h1>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    Versiya {appVersion}
                  </p>
                </div>
              </div>

              <div
                className="border-t divide-y text-sm"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div
                  className="py-3.5 flex items-center justify-between gap-4"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <span style={{ color: 'var(--text-secondary)' }}>Muallif</span>
                  <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                    Azamat Raximov
                  </span>
                </div>

                <div
                  className="py-3.5 flex items-center justify-between gap-4"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <span style={{ color: 'var(--text-secondary)' }}>Manzil</span>
                  <span style={{ color: 'var(--text-primary)' }}>Sirdaryo, Guliston</span>
                </div>

                <div
                  className="py-3.5 flex items-center justify-between gap-4"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <span style={{ color: 'var(--text-secondary)' }}>Telegram</span>
                  <button
                    type="button"
                    onClick={() => window.yuklaUz.system.openExternal('https://t.me/azamat_442')}
                    className="inline-flex items-center gap-1 font-medium hover:underline cursor-pointer"
                    style={{ color: 'var(--brand-red)' }}
                  >
                    <span>t.me/azamat_442</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div
                  className="py-3.5 flex items-center justify-between gap-4 border-b"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <span style={{ color: 'var(--text-secondary)' }}>Instagram</span>
                  <button
                    type="button"
                    onClick={() =>
                      window.yuklaUz.system.openExternal('https://instagram.com/azamat.builds/')
                    }
                    className="inline-flex items-center gap-1 font-medium hover:underline cursor-pointer"
                    style={{ color: 'var(--brand-red)' }}
                  >
                    <span>instagram.com/azamat.builds</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
