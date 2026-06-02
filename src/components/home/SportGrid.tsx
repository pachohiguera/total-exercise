'use client';

import type { Sport } from '@/types';

interface SportOption {
  id: Sport;
  label: string;
  emoji: string;
  subtitle: string;
  color: string;
}

const SPORTS: SportOption[] = [
  { id: 'savage', label: 'Savage', emoji: '🏃', subtitle: 'Treadmill + Weights', color: 'bg-red-600 hover:bg-red-500' },
  { id: 'stride', label: 'Stride', emoji: '🚴', subtitle: 'Bike + Weights', color: 'bg-orange-600 hover:bg-orange-500' },
  { id: 'les_trois', label: 'Les Trois', emoji: '⚡', subtitle: '5-Station Circuit', color: 'bg-purple-600 hover:bg-purple-500' },
  { id: 'outdoor_running', label: 'Run', emoji: '🌳', subtitle: 'Outdoor Running', color: 'bg-green-600 hover:bg-green-500' },
  { id: 'outdoor_cycling', label: 'Ride', emoji: '🚵', subtitle: 'Outdoor Cycling', color: 'bg-blue-600 hover:bg-blue-500' },
  { id: 'golf', label: 'Golf', emoji: '⛳', subtitle: 'Log Round', color: 'bg-emerald-700 hover:bg-emerald-600' },
];

interface Props {
  onSelect: (sport: Sport) => void;
  loading: boolean;
}

export function SportGrid({ onSelect, loading }: Props) {
  return (
    <div className="grid grid-cols-2 gap-3 px-4">
      {SPORTS.map((sport) => (
        <button
          key={sport.id}
          onClick={() => onSelect(sport.id)}
          disabled={loading}
          className={`${sport.color} text-white rounded-2xl p-5 text-left transition-all active:scale-95 disabled:opacity-50`}
        >
          <div className="text-3xl mb-2">{sport.emoji}</div>
          <div className="font-bold text-lg leading-tight">{sport.label}</div>
          <div className="text-xs opacity-80 mt-0.5">{sport.subtitle}</div>
        </button>
      ))}
    </div>
  );
}
