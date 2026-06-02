import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json([]);

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  const fromDate = sevenDaysAgo.toISOString().split('T')[0];

  const { data } = await supabase
    .from('sessions')
    .select('*')
    .eq('user_id', user.id)
    .gte('date', fromDate)
    .order('date', { ascending: true });

  return NextResponse.json(data || []);
}
