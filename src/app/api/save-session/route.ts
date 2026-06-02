import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type { Sport, Feeling, GeneratedSession } from '@/types';

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json() as {
    sport: Sport;
    blocksCompleted: number;
    durationMinutes: number;
    feeling: Feeling | null;
    sessionData: GeneratedSession;
  };

  const { data, error } = await supabase
    .from('sessions')
    .insert({
      user_id: user.id,
      date: new Date().toISOString().split('T')[0],
      sport: body.sport,
      blocks_completed: body.blocksCompleted,
      duration_minutes: body.durationMinutes,
      feeling: body.feeling,
      session_data: body.sessionData,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ session: data });
}
