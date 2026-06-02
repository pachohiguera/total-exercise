'use client';

import { useState } from 'react';
import { MapPin, Clock, ChevronRight } from 'lucide-react';
import type { OutdoorSession, Feeling } from '@/types';

interface Props {
  session: OutdoorSession;
  onComplete: (feeling: Feeling) => void;
}

const FEELINGS: { id: Feeling; label: string; emoji: string }[] = [
  { id: 'easy', label: 'Easy', emoji: '😌' },
  { id: 'just_right', label: 'Just Right', emoji: '😊' },
  { id: 'hard', label: 'Hard', emoji: '😤' },
];

export function OutdoorSessionView({ session, onComplete }: Props) {
  const [stage, setStage] = useState<'plan' | 'stretches' | 'log'>('plan');
  const [stretchIndex, setStretchIndex] = useState(0);

  if (stage === 'plan') {
    return (
      <div className="min-h-screen bg-zinc-900 flex flex-col px-6 py-10">
        <h2 className="text-2xl font-bold text-white mb-2">
          {session.sport === 'outdoor_running' ? "Today's Run" : "Today's Ride"}
        </h2>
        <p className="text-zinc-400 mb-8 text-sm">{session.rationale}</p>

        <div className="flex gap-4 mb-10">
          <div className="flex-1 bg-zinc-800 rounded-2xl p-5 text-center">
            <MapPin className="mx-auto mb-2 text-green-400" size={24} />
            <div className="text-3xl font-black text-white">{session.suggestedDistance}</div>
            <div className="text-zinc-400 text-xs mt-1">km</div>
          </div>
          <div className="flex-1 bg-zinc-800 rounded-2xl p-5 text-center">
            <Clock className="mx-auto mb-2 text-blue-400" size={24} />
            <div className="text-2xl font-black text-white">{session.suggestedPace}</div>
            <div className="text-zinc-400 text-xs mt-1">pace</div>
          </div>
        </div>

        <button
          onClick={() => setStage('stretches')}
          className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-4 rounded-2xl transition-colors flex items-center justify-center gap-2"
        >
          Done — Stretch <ChevronRight size={20} />
        </button>
      </div>
    );
  }

  if (stage === 'stretches') {
    const stretch = session.cooldownStretches[stretchIndex];
    const isLast = stretchIndex === session.cooldownStretches.length - 1;
    return (
      <div className="min-h-screen bg-teal-900 flex flex-col items-center justify-center px-6 text-center">
        <div className="text-zinc-400 text-xs uppercase tracking-widest mb-4">
          Stretch {stretchIndex + 1} / {session.cooldownStretches.length}
        </div>
        <div className="text-4xl font-bold text-white mb-3">{stretch.name}</div>
        <div className="text-zinc-300 mb-4">{stretch.description}</div>
        <div className="text-teal-300 font-semibold mb-10">{stretch.duration}s</div>
        <button
          onClick={() => isLast ? setStage('log') : setStretchIndex((i) => i + 1)}
          className="w-full bg-white/10 hover:bg-white/20 text-white font-bold py-4 rounded-2xl transition-colors"
        >
          {isLast ? 'Log Session' : 'Next →'}
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-900 flex flex-col items-center justify-center px-6 text-center">
      <div className="text-3xl font-bold text-white mb-2">How did it feel?</div>
      <p className="text-zinc-400 mb-8 text-sm">This helps Claude plan your next session.</p>
      <div className="flex flex-col gap-3 w-full max-w-xs">
        {FEELINGS.map((f) => (
          <button
            key={f.id}
            onClick={() => onComplete(f.id)}
            className="bg-zinc-800 hover:bg-zinc-700 text-white font-semibold py-4 rounded-2xl flex items-center justify-center gap-3 text-lg transition-colors"
          >
            <span className="text-2xl">{f.emoji}</span> {f.label}
          </button>
        ))}
      </div>
    </div>
  );
}
