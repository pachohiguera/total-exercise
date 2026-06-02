'use client';

import { useEffect, useState } from 'react';
import { SportGrid } from '@/components/home/SportGrid';
import { WeekStrip } from '@/components/home/WeekStrip';
import { SessionTimer } from '@/components/session/SessionTimer';
import { OutdoorSessionView } from '@/components/session/OutdoorSessionView';
import { PostSessionModal } from '@/components/session/PostSessionModal';
import type {
  Sport,
  GeneratedSession,
  OutdoorSession,
  Feeling,
  DbSession,
} from '@/types';

type AppState =
  | { screen: 'home' }
  | { screen: 'loading'; sport: Sport }
  | { screen: 'timer'; session: GeneratedSession }
  | { screen: 'outdoor'; session: OutdoorSession }
  | { screen: 'golf' }
  | { screen: 'post'; session: GeneratedSession; durationSeconds: number; blocksCompleted: number };

export default function HomePage() {
  const [state, setState] = useState<AppState>({ screen: 'home' });
  const [weekSessions, setWeekSessions] = useState<DbSession[]>([]);
  const [greeting, setGreeting] = useState('');

  useEffect(() => {
    const h = new Date().getHours();
    setGreeting(h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening');
    fetchWeekSessions();
  }, []);

  async function fetchWeekSessions() {
    try {
      const res = await fetch('/api/week-sessions');
      if (res.ok) setWeekSessions(await res.json());
    } catch {}
  }

  async function handleSportSelect(sport: Sport) {
    setState({ screen: 'loading', sport });
    try {
      const res = await fetch('/api/generate-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sport }),
      });
      const { session } = await res.json() as { session: GeneratedSession };

      if (sport === 'golf') {
        setState({ screen: 'golf' });
        await saveSession(session, 0, 0, null);
        return;
      }
      if (sport === 'outdoor_running' || sport === 'outdoor_cycling') {
        setState({ screen: 'outdoor', session: session as OutdoorSession });
        return;
      }
      setState({ screen: 'timer', session });
    } catch {
      setState({ screen: 'home' });
    }
  }

  async function handleTimerEnd(blocksCompleted: number, durationSeconds: number) {
    if (state.screen !== 'timer') return;
    setState({ screen: 'post', session: state.session, durationSeconds, blocksCompleted });
  }

  async function handleOutdoorComplete(feeling: Feeling) {
    if (state.screen !== 'outdoor') return;
    await saveSession(state.session, 0, 0, feeling);
    setState({ screen: 'home' });
    fetchWeekSessions();
  }

  async function handlePostLog(feeling: Feeling) {
    if (state.screen !== 'post') return;
    await saveSession(state.session, state.blocksCompleted, Math.round(state.durationSeconds / 60), feeling);
    setState({ screen: 'home' });
    fetchWeekSessions();
  }

  async function saveSession(
    session: GeneratedSession,
    blocksCompleted: number,
    durationMinutes: number,
    feeling: Feeling | null
  ) {
    await fetch('/api/save-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sport: session.sport,
        blocksCompleted,
        durationMinutes,
        feeling,
        sessionData: session,
      }),
    });
  }

  if (state.screen === 'timer') {
    return <SessionTimer session={state.session} onSessionEnd={handleTimerEnd} />;
  }

  if (state.screen === 'outdoor') {
    return <OutdoorSessionView session={state.session} onComplete={handleOutdoorComplete} />;
  }

  if (state.screen === 'golf') {
    return (
      <div className="min-h-screen bg-zinc-900 flex flex-col items-center justify-center px-6 text-center">
        <div className="text-5xl mb-4">⛳</div>
        <div className="text-2xl font-bold text-white mb-2">Golf session logged!</div>
        <button
          onClick={() => { setState({ screen: 'home' }); fetchWeekSessions(); }}
          className="mt-8 bg-zinc-700 text-white px-8 py-3 rounded-2xl font-semibold"
        >
          Back home
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-md mx-auto">
        <div className="px-4 pt-14 pb-6">
          <div className="text-zinc-400 text-sm">{greeting}, Francisco 👋</div>
          <div className="text-2xl font-bold mt-0.5">Total Exercise</div>
        </div>

        <div className="mb-6">
          <div className="px-4 mb-3 text-xs text-zinc-500 uppercase tracking-widest">This week</div>
          <WeekStrip sessions={weekSessions} />
        </div>

        <div className="px-4 mb-3 text-xs text-zinc-500 uppercase tracking-widest">
          {state.screen === 'loading' ? 'Generating with Claude...' : "What's today?"}
        </div>
        <SportGrid onSelect={handleSportSelect} loading={state.screen === 'loading'} />
      </div>

      {state.screen === 'post' && (
        <PostSessionModal durationSeconds={state.durationSeconds} onLog={handlePostLog} />
      )}
    </div>
  );
}
