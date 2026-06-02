'use client';

import type { Feeling } from '@/types';

interface Props {
  durationSeconds: number;
  onLog: (feeling: Feeling) => void;
}

const FEELINGS: { id: Feeling; label: string; emoji: string }[] = [
  { id: 'easy', label: 'Easy', emoji: '😌' },
  { id: 'just_right', label: 'Just Right', emoji: '😊' },
  { id: 'hard', label: 'Hard', emoji: '😤' },
];

export function PostSessionModal({ durationSeconds, onLog }: Props) {
  const mins = Math.round(durationSeconds / 60);
  return (
    <div className="fixed inset-0 bg-black/80 flex items-end z-50">
      <div className="bg-zinc-900 rounded-t-3xl w-full px-6 pb-safe pb-10 pt-8">
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">🎉</div>
          <div className="text-xl font-bold text-white">Session Complete!</div>
          <div className="text-zinc-400 text-sm mt-1">{mins} minutes</div>
        </div>
        <div className="text-sm text-zinc-400 text-center mb-4">How did it feel?</div>
        <div className="flex flex-col gap-3">
          {FEELINGS.map((f) => (
            <button
              key={f.id}
              onClick={() => onLog(f.id)}
              className="bg-zinc-800 hover:bg-zinc-700 text-white font-semibold py-4 rounded-2xl flex items-center justify-center gap-3 text-lg transition-colors"
            >
              <span className="text-2xl">{f.emoji}</span> {f.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
