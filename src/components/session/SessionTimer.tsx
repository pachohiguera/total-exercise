'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Pause, Play, SkipForward, X } from 'lucide-react';
import { acquireWakeLock, releaseWakeLock } from '@/lib/wakelock';
import type {
  GeneratedSession,
  ActionBlackSession,
  LesTroisSession,
  TimerPhase,
  Intensity,
} from '@/types';

// ─── Phase Schedule ──────────────────────────────────────────────────────────

interface PhaseStep {
  phase: TimerPhase;
  duration: number; // seconds
  label: string;
  sublabel?: string;
  upNext?: string;
  intensity?: Intensity;
  blockIndex?: number;
  roundIndex?: number;
}

function buildActionBlackSchedule(session: ActionBlackSession): PhaseStep[] {
  const steps: PhaseStep[] = [];
  steps.push({ phase: 'warmup', duration: 5 * 60, label: 'Warm Up', sublabel: '5 minutes easy movement' });

  const totalBlocks = session.blocks.length; // 10
  session.blocks.forEach((sb, i) => {
    const b = sb.block;
    const nextBlock = session.blocks[i + 1];
    const upNextLabel = nextBlock
      ? nextBlock.block.type === 'weights'
        ? `Weights: ${nextBlock.block.exerciseA} / ${nextBlock.block.exerciseB}`
        : 'Cardio block'
      : i < totalBlocks - 1 ? 'Cool Down' : undefined;

    if (b.type === 'weights') {
      // 4 minutes: exercise A (1min) → B (1min) → A (1min) → B (1min)
      const exercises = [b.exerciseA, b.exerciseB, b.exerciseA, b.exerciseB];
      exercises.forEach((ex, m) => {
        steps.push({
          phase: 'block_active',
          duration: 60,
          label: ex,
          sublabel: `Weights block ${Math.floor(i / 2) + 1} of 5 · minute ${m + 1}/4`,
          upNext: m === 3 ? '1 min rest' : exercises[m + 1],
          blockIndex: i,
        });
      });
    } else {
      // cardio block: 4 minutes with intensities
      b.intensities.forEach((intensity, m) => {
        const cardioName = session.sport === 'savage' ? 'Treadmill' : 'Bike';
        steps.push({
          phase: 'block_active',
          duration: 60,
          label: cardioName,
          sublabel: `Cardio block · minute ${m + 1}/4`,
          intensity,
          upNext: m === 3 ? '1 min rest' : `${b.intensities[m + 1]} intensity`,
          blockIndex: i,
        });
      });
    }

    // 1 minute rest after each block (except last)
    if (i < totalBlocks - 1) {
      steps.push({
        phase: 'block_rest',
        duration: 60,
        label: 'Rest',
        sublabel: 'Catch your breath',
        upNext: upNextLabel,
        blockIndex: i,
      });
    }
  });

  // Cool down stretches
  session.cooldownStretches.forEach((s, i) => {
    steps.push({
      phase: 'cooldown',
      duration: s.duration,
      label: s.name,
      sublabel: s.description,
      upNext: session.cooldownStretches[i + 1]?.name,
    });
  });

  steps.push({ phase: 'done', duration: 0, label: 'Done!', sublabel: 'Great session' });
  return steps;
}

function buildLesTroisSchedule(session: LesTroisSession): PhaseStep[] {
  const steps: PhaseStep[] = [];
  steps.push({ phase: 'warmup', duration: 5 * 60, label: 'Warm Up', sublabel: '5 minutes easy movement' });

  for (let round = 0; round < 2; round++) {
    session.stations.forEach((station, i) => {
      const nextStation = session.stations[i + 1];
      steps.push({
        phase: 'station_active',
        duration: 4 * 60,
        label: station.label,
        sublabel: `Round ${round + 1} · Station ${i + 1}/5`,
        upNext: nextStation ? `${nextStation.label} (rest first)` : round === 0 ? 'Round 2 starts' : 'Cool Down',
        blockIndex: i,
        roundIndex: round,
      });
      // rest after each station
      const isLastOfSession = round === 1 && i === session.stations.length - 1;
      if (!isLastOfSession) {
        steps.push({
          phase: 'station_rest',
          duration: 60,
          label: 'Rest',
          sublabel: 'Catch your breath',
          upNext: nextStation
            ? nextStation.label
            : round === 0 ? `Round 2 – ${session.stations[0].label}` : 'Cool Down',
          blockIndex: i,
          roundIndex: round,
        });
      }
    });
  }

  session.cooldownStretches.forEach((s, i) => {
    steps.push({
      phase: 'cooldown',
      duration: s.duration,
      label: s.name,
      sublabel: s.description,
      upNext: session.cooldownStretches[i + 1]?.name,
    });
  });

  steps.push({ phase: 'done', duration: 0, label: 'Done!', sublabel: 'Great session' });
  return steps;
}

// ─── Intensity colors ────────────────────────────────────────────────────────

const INTENSITY_STYLE: Record<Intensity, { bg: string; label: string }> = {
  basic: { bg: 'bg-blue-600', label: 'BASIC' },
  medium: { bg: 'bg-yellow-500', label: 'MEDIUM' },
  high: { bg: 'bg-red-600', label: 'HIGH' },
};

// ─── Component ───────────────────────────────────────────────────────────────

interface Props {
  session: GeneratedSession;
  onSessionEnd: (blocksCompleted: number, durationSeconds: number) => void;
}

export function SessionTimer({ session, onSessionEnd }: Props) {
  const steps = useRef<PhaseStep[]>(
    session.sport === 'les_trois'
      ? buildLesTroisSchedule(session as LesTroisSession)
      : buildActionBlackSchedule(session as ActionBlackSession)
  );

  const [stepIndex, setStepIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(steps.current[0]?.duration ?? 0);
  const [isPaused, setIsPaused] = useState(false);
  const [totalElapsed, setTotalElapsed] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const current = steps.current[stepIndex];
  const next = steps.current[stepIndex + 1];

  const advance = useCallback(() => {
    setStepIndex((prev) => {
      const nextIdx = prev + 1;
      if (nextIdx >= steps.current.length) return prev;
      setSecondsLeft(steps.current[nextIdx].duration);
      return nextIdx;
    });
  }, []);

  // Wake lock
  useEffect(() => {
    acquireWakeLock();
    return () => { releaseWakeLock(); };
  }, []);

  // Timer tick
  useEffect(() => {
    if (isPaused || current?.phase === 'done') {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          advance();
          return 0;
        }
        return s - 1;
      });
      setTotalElapsed((t) => t + 1);
    }, 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isPaused, stepIndex, current?.phase, advance]);

  // End session when done phase is reached
  useEffect(() => {
    if (current?.phase === 'done') {
      releaseWakeLock();
      const blocksCompleted = steps.current.filter(
        (s) => s.phase === 'block_active' || s.phase === 'station_active'
      ).length;
      onSessionEnd(blocksCompleted, totalElapsed);
    }
  }, [current?.phase]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!current) return null;

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const timeStr = `${mins}:${secs.toString().padStart(2, '0')}`;

  const isRest = current.phase === 'block_rest' || current.phase === 'station_rest';
  const isWarmup = current.phase === 'warmup';
  const isCooldown = current.phase === 'cooldown';
  const isDone = current.phase === 'done';

  const bgColor = isDone
    ? 'bg-green-900'
    : isCooldown
    ? 'bg-teal-900'
    : isRest
    ? 'bg-zinc-800'
    : isWarmup
    ? 'bg-zinc-900'
    : current.intensity
    ? INTENSITY_STYLE[current.intensity].bg
    : 'bg-zinc-900';

  return (
    <div className={`fixed inset-0 ${bgColor} flex flex-col transition-colors duration-500`}>
      {/* Phase label + intensity */}
      <div className="flex items-center justify-between px-6 pt-safe pt-6">
        <div className="flex items-center gap-2">
          {current.phase === 'warmup' && <span className="text-zinc-400 text-sm font-semibold uppercase tracking-widest">Warm Up</span>}
          {current.phase === 'cooldown' && <span className="text-teal-300 text-sm font-semibold uppercase tracking-widest">Cool Down</span>}
          {(current.phase === 'block_active' || current.phase === 'station_active') && current.intensity && (
            <span className="text-white text-sm font-bold uppercase tracking-widest">
              {INTENSITY_STYLE[current.intensity].label}
            </span>
          )}
          {isRest && <span className="text-zinc-300 text-sm font-semibold uppercase tracking-widest">Rest</span>}
        </div>
        <button
          onClick={() => {
            releaseWakeLock();
            onSessionEnd(
              steps.current.filter((s, i) => i < stepIndex && (s.phase === 'block_active' || s.phase === 'station_active')).length,
              totalElapsed
            );
          }}
          className="text-zinc-500 hover:text-white p-1"
        >
          <X size={22} />
        </button>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <div className="text-7xl font-black tabular-nums text-white mb-4">
          {isDone ? '🎉' : timeStr}
        </div>
        <div className="text-3xl font-bold text-white mb-2">{current.label}</div>
        {current.sublabel && (
          <div className="text-zinc-300 text-sm max-w-xs">{current.sublabel}</div>
        )}
      </div>

      {/* Up next */}
      {next && !isDone && (
        <div className="px-6 pb-4">
          <div className="bg-black/30 rounded-xl px-4 py-3 text-center">
            <span className="text-zinc-400 text-xs uppercase tracking-widest">Up next · </span>
            <span className="text-zinc-200 text-sm">{current.upNext ?? next.label}</span>
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex justify-center gap-6 px-6 pb-safe pb-8">
        <button
          onClick={() => setIsPaused((p) => !p)}
          className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 active:scale-95 transition-all"
        >
          {isPaused ? <Play size={28} className="text-white" /> : <Pause size={28} className="text-white" />}
        </button>
        <button
          onClick={advance}
          className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 active:scale-95 transition-all"
        >
          <SkipForward size={28} className="text-white" />
        </button>
      </div>
    </div>
  );
}
