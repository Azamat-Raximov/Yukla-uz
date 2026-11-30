import { ArrowRight, Captions, Gift, ListVideo, Music, Sparkles } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface WelcomeCapabilitiesProps {
  onStart: () => void;
}

const FEATURES = [
  {
    icon: Gift,
    title: 'Mutlaqo bepul',
    desc: "Hech qanday to'lov, obuna yoki bezovta qiluvchi reklamalarsiz foydalaning.",
  },
  {
    icon: ListVideo,
    title: 'Pleylistlarni ham yuklab olish',
    desc: "Butun pleylistni bir vaqtda yoki faqat o'zingiz xohlagan videolarni tanlab yuklang.",
  },
  {
    icon: Sparkles,
    title: 'Istalgan sifatda yuklab olish',
    desc: '4K, 2K, 1080p, 720p va boshqa xohlagan sifatingizda MP4 formatida yuklab oling.',
  },
  {
    icon: Music,
    title: 'Audioni ham alohida yuklab olish mumkin',
    desc: "Videolarning ovozini MP3, M4A, WAV, OPUS yoki FLAC formatida ajratib oling.",
  },
  {
    icon: Captions,
    title: 'Video bilan birga istalgan subtitr formati',
    desc: 'Videolarni SRT, VTT, ASS yoki LRC subtitr fayllari bilan birga yuklab oling.',
  },
];

export function WelcomeCapabilities({ onStart }: WelcomeCapabilitiesProps) {
  return (
    <div
      className="h-full w-full flex flex-col items-center justify-center p-6 overflow-y-auto"
      style={{ backgroundColor: 'var(--bg-app)' }}
    >
      <div className="w-full max-w-xl flex flex-col items-center">
        <BrandLogo size="md" />

        <h1 className="mt-5 text-2xl font-bold text-center" style={{ color: 'var(--text-primary)' }}>
          Yukla Uz dasturiga xush kelibsiz!
        </h1>
        <p className="mt-1.5 text-sm text-center" style={{ color: 'var(--text-secondary)' }}>
          Hammasi tayyor. Dasturning asosiy imkoniyatlari bilan tanishing:
        </p>

        <div className="mt-6 w-full space-y-2.5">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="flex items-start gap-3.5 rounded-2xl p-3.5 border"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div
                  className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--brand-red-soft)',
                    color: 'var(--brand-red)',
                  }}
                >
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {feat.title}
                  </h2>
                  <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {feat.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onStart}
          className="mt-6 w-full py-3.5 px-6 rounded-full font-semibold text-white text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
          style={{ backgroundColor: 'var(--brand-red)' }}
        >
          Boshlash
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
