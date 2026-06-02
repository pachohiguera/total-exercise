export type Sport =
  | 'savage'
  | 'stride'
  | 'les_trois'
  | 'outdoor_running'
  | 'outdoor_cycling'
  | 'golf';

export type Intensity = 'basic' | 'medium' | 'high';
export type Feeling = 'easy' | 'just_right' | 'hard';

export interface CardioBlock {
  type: 'cardio';
  intensities: Intensity[]; // 4 minutes, one per minute
}

export interface WeightsBlock {
  type: 'weights';
  exerciseA: string;
  exerciseB: string;
}

export type Block = CardioBlock | WeightsBlock;

export interface SessionBlock {
  blockIndex: number; // 0-9
  block: Block;
}

// Action Black session (Savage / Stride)
export interface ActionBlackSession {
  sport: 'savage' | 'stride';
  blocks: SessionBlock[]; // 10 blocks alternating weights/cardio
  cooldownStretches: Stretch[];
}

// Les Trois session
export interface LesTroisStation {
  name: 'treadmill' | 'bike' | 'rowing' | 'airbike' | 'abs';
  label: string;
}

export interface LesTroisSession {
  sport: 'les_trois';
  stations: LesTroisStation[];
  cooldownStretches: Stretch[];
}

// Outdoor session
export interface OutdoorSession {
  sport: 'outdoor_running' | 'outdoor_cycling';
  suggestedDistance: number; // km
  suggestedPace: string; // e.g. "5:30 min/km"
  rationale: string;
  cooldownStretches: Stretch[];
}

// Golf session (log only)
export interface GolfSession {
  sport: 'golf';
  notes?: string;
}

export type GeneratedSession =
  | ActionBlackSession
  | LesTroisSession
  | OutdoorSession
  | GolfSession;

export interface Stretch {
  name: string;
  duration: number; // seconds
  description: string;
}

// DB types
export interface DbSession {
  id: string;
  user_id: string;
  date: string; // ISO date
  sport: Sport;
  blocks_completed: number;
  duration_minutes: number;
  feeling: Feeling | null;
  session_data: GeneratedSession;
  created_at: string;
}

export interface DbUser {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

// Timer state
export type TimerPhase =
  | 'warmup'
  | 'block_active'
  | 'block_rest'
  | 'station_active' // Les Trois
  | 'station_rest'   // Les Trois
  | 'cooldown'
  | 'done';

export interface TimerState {
  phase: TimerPhase;
  secondsLeft: number;
  currentBlockIndex: number; // 0-9 for AB, 0-4 for LesTrois stations
  currentRound: number; // for LesTrois (1 or 2)
  currentMinuteInBlock: number; // 0-3 within a cardio block
  isPaused: boolean;
  totalElapsedSeconds: number;
}
