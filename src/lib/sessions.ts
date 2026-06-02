import { createClient } from '@/lib/supabase/client';
import type { DbSession, Sport, Feeling, GeneratedSession } from '@/types';

export async function saveSession(params: {
  sport: Sport;
  blocksCompleted: number;
  durationMinutes: number;
  feeling: Feeling | null;
  sessionData: GeneratedSession;
}): Promise<DbSession | null> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('sessions')
    .insert({
      user_id: user.id,
      date: new Date().toISOString().split('T')[0],
      sport: params.sport,
      blocks_completed: params.blocksCompleted,
      duration_minutes: params.durationMinutes,
      feeling: params.feeling,
      session_data: params.sessionData,
    })
    .select()
    .single();

  if (error) {
    console.error('Error saving session:', error);
    return null;
  }
  return data;
}

export async function getWeekSessions(): Promise<DbSession[]> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  const fromDate = sevenDaysAgo.toISOString().split('T')[0];

  const { data, error } = await supabase
    .from('sessions')
    .select('*')
    .eq('user_id', user.id)
    .gte('date', fromDate)
    .order('date', { ascending: true });

  if (error) {
    console.error('Error fetching sessions:', error);
    return [];
  }
  return data || [];
}

export async function getRecentSessions(limit = 14): Promise<DbSession[]> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('sessions')
    .select('*')
    .eq('user_id', user.id)
    .order('date', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Error fetching recent sessions:', error);
    return [];
  }
  return data || [];
}
