import { ArrowUp } from 'lucide-react';
import type { QueueItem } from '../types';
import { QueueItemCard } from './QueueItemCard';

interface QueueViewProps {
  items: QueueItem[];
  onRemove: (queueId: string) => void;
  onCancel: (queueId: string) => void;
  onRetry: (queueId: string) => void;
  onShowInFolder: (filePath: string) => void;
}

export function QueueView({
  items,
  onRemove,
  onCancel,
  onRetry,
  onShowInFolder,
}: QueueViewProps) {
  if (items.length === 0) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center p-8 text-center">
        <div
          className="h-20 w-20 rounded-full flex items-center justify-center mb-5"
          style={{
            backgroundColor: 'var(--brand-red-soft)',
            color: 'var(--brand-red)',
          }}
        >
          <ArrowUp className="h-10 w-10 stroke-[2.2]" />
        </div>
        <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
          Navbat bo'sh
        </h2>
        <p className="mt-1.5 text-sm max-w-sm" style={{ color: 'var(--text-secondary)' }}>
          Boshlash uchun yuqoridagi maydonga YouTube video yoki pleylist havolasini tashlang.
        </p>
      </main>
    );
  }

  return (
    <main className="flex-1 overflow-y-auto px-5 py-4">
      <div className="max-w-5xl mx-auto space-y-3">
        {items.map((item) => (
          <QueueItemCard
            key={item.queueId}
            item={item}
            onRemove={onRemove}
            onCancel={onCancel}
            onRetry={onRetry}
            onShowInFolder={onShowInFolder}
          />
        ))}
      </div>
    </main>
  );
}
