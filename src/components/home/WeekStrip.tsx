'use client';

import type { DbSession, Sport } from '@/types';

const SPORT_EMOJI: Record<Sport, string> = {
  savage: '🏃',
  stride: '🚴',
  les_trois: '⚡',
  outdoor_running: '🌳',
  outdoor_cycling: '🚵',
  golf: '⛳',
};

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getWeekDays(): string[] {
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0=Sun
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d.toISOString().split('T')[0];
  });
}

interface Props {
  sessions: DbSession[];
}

export function WeekStrip({ sessions }: Props) {
  const weekDays = getWeekDays();
  const today = new Date().toISOString().split('T')[0];
  const byDate = new Map(sessions.map((s) => [s.date, s]));

  return (
    <div className="flex justify-between px-4">
      {weekDays.map((date, i) => {
        const session = byDate.get(date);
        const isToday = date === today;
        return (
          <div key={date} className="flex flex-col items-center gap-1">
            <span className={`text-xs font-medium ${isToday ? 'text-white' : 'text-zinc-500'}`}>
              {DAY_LABELS[i]}
            </span>
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center text-lg
                ${isToday ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : ''}
                ${session ? 'bg-zinc-700' : 'bg-zinc-800'}`}
            >
              {session ? SPORT_EMOJI[session.sport] : (
                <span className="w-2 h-2 rounded-full bg-zinc-600 block" />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
