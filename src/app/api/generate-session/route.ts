import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@/lib/supabase/server';
import type {
  Sport,
  ActionBlackSession,
  LesTroisSession,
  OutdoorSession,
  GolfSession,
  GeneratedSession,
  Intensity,
} from '@/types';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const CARDIO_SPORT: Record<'savage' | 'stride', string> = {
  savage: 'treadmill running',
  stride: 'stationary bike',
};

function buildActionBlackPrompt(sport: 'savage' | 'stride', recentExercises: string[]): string {
  return `You are a fitness coach generating a workout for the "${sport === 'savage' ? 'Savage' : 'Stride'}" session (${CARDIO_SPORT[sport]} + weights).

Session structure:
- 10 blocks alternating: weights (odd indices 0,2,4,6,8) and cardio (even indices 1,3,5,7,9)
- Each block is 4 active minutes + 1 minute rest
- Weights block: exercise A and exercise B alternated (1 min each × 2)
- Cardio block: 4 intensity levels (one per minute), chosen from basic/medium/high in any order

Recent exercises used (avoid repeating these): ${recentExercises.join(', ') || 'none'}

Return ONLY valid JSON with this exact shape:
{
  "sport": "${sport}",
  "blocks": [
    {"blockIndex": 0, "block": {"type": "weights", "exerciseA": "...", "exerciseB": "..."}},
    {"blockIndex": 1, "block": {"type": "cardio", "intensities": ["basic","medium","high","high"]}},
    ... (10 total blocks)
  ],
  "cooldownStretches": [
    {"name": "...", "duration": 30, "description": "..."},
    ... (6-8 stretches)
  ]
}

Rules:
- Pick varied, full-body weight exercises (squats, lunges, push-ups, rows, shoulder press, bicep curls, tricep dips, deadlifts, planks, etc.)
- Cooldown stretches must target muscles used in this session
- No extra text, only JSON`;
}

function buildLesTroisPrompt(): string {
  return `Generate a Les Trois session with 5 rotating stations.

Stations are always in this order: treadmill, bike, rowing, airbike, abs
Each station is 4 minutes active + 1 minute rest, repeated for 2 full rounds.

Return ONLY valid JSON:
{
  "sport": "les_trois",
  "stations": [
    {"name": "treadmill", "label": "Treadmill"},
    {"name": "bike", "label": "Stationary Bike"},
    {"name": "rowing", "label": "Rowing Machine"},
    {"name": "airbike", "label": "Air Bike"},
    {"name": "abs", "label": "Abs Circuit"}
  ],
  "cooldownStretches": [
    {"name": "...", "duration": 30, "description": "..."},
    ... (8-10 full-body stretches)
  ]
}`;
}

function buildOutdoorPrompt(sport: 'outdoor_running' | 'outdoor_cycling', history: string): string {
  const type = sport === 'outdoor_running' ? 'running' : 'cycling';
  return `You are a ${type} coach. Based on the athlete's recent history, suggest today's ${type} workout.

Recent sessions (last 14 days):
${history || 'No recent sessions.'}

Return ONLY valid JSON:
{
  "sport": "${sport}",
  "suggestedDistance": 8.5,
  "suggestedPace": "5:30 min/km",
  "rationale": "Brief explanation of why this distance/pace",
  "cooldownStretches": [
    {"name": "...", "duration": 30, "description": "..."},
    ... (5-6 stretches for ${type})
  ]
}

Pacing guidelines:
${sport === 'outdoor_running' ? '- Easy: 6:00+/km, Moderate: 5:00-6:00, Hard: sub 5:00' : '- Easy: 20-24 km/h avg, Moderate: 24-28, Hard: 28+'}`;
}

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { sport } = await req.json() as { sport: Sport };

  // Fetch recent sessions for context
  const { data: recentSessions } = await supabase
    .from('sessions')
    .select('sport, date, session_data, feeling')
    .eq('user_id', user.id)
    .order('date', { ascending: false })
    .limit(14);

  let prompt: string;

  if (sport === 'savage' || sport === 'stride') {
    const recentExercises: string[] = [];
    recentSessions?.slice(0, 2).forEach((s) => {
      const data = s.session_data as ActionBlackSession;
      if (data?.blocks) {
        data.blocks.forEach((b) => {
          if (b.block.type === 'weights') {
            recentExercises.push(b.block.exerciseA, b.block.exerciseB);
          }
        });
      }
    });
    prompt = buildActionBlackPrompt(sport, recentExercises);
  } else if (sport === 'les_trois') {
    prompt = buildLesTroisPrompt();
  } else if (sport === 'outdoor_running' || sport === 'outdoor_cycling') {
    const historyLines = (recentSessions || [])
      .filter((s) => s.sport === sport)
      .map((s) => {
        const data = s.session_data as OutdoorSession;
        return `${s.date}: ${data.suggestedDistance}km @ ${data.suggestedPace}, felt: ${s.feeling || 'not logged'}`;
      })
      .join('\n');
    prompt = buildOutdoorPrompt(sport, historyLines);
  } else {
    // Golf — no generation needed
    const session: GolfSession = { sport: 'golf' };
    return NextResponse.json({ session });
  }

  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 2048,
    messages: [{ role: 'user', content: prompt }],
  });

  const text = (message.content[0] as { type: string; text: string }).text;
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    return NextResponse.json({ error: 'Failed to parse Claude response' }, { status: 500 });
  }

  const session = JSON.parse(jsonMatch[0]) as GeneratedSession;
  return NextResponse.json({ session });
}
