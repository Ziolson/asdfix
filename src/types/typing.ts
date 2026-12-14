export type FingerId =
  | 'left-pinky'
  | 'left-ring'
  | 'left-middle'
  | 'left-index'
  | 'right-index'
  | 'right-middle'
  | 'right-ring'
  | 'right-pinky'
  | 'thumb';

export type HandSide = 'left' | 'right' | 'both';

export type DrillMode =
  | 'left-reanchor'
  | 'right-anti-index'
  | 'balanced-rehab'
  | 'adaptive-weakness';

export type AppLanguage = 'en' | 'pl';

export type AppView = 'practice' | 'heatmap' | 'history';

export type KeyHeatmapTier = 'nodata' | 'fast' | 'slow' | 'error';

export interface FingerMeta {
  id: FingerId;
  label: string;
  shortLabel: string;
  hand: HandSide;
  homeKey: string;
  accentHex: string;
  bgTint: string;
  borderTint: string;
  textTint: string;
  isRehabFocus: boolean;
}

export interface KeyDef {
  key: string;
  label: string;
  finger: FingerId;
  widthUnit: number;
  isHomeKey?: boolean;
  isHomingBump?: boolean;
  isRightAlt?: boolean;
}

export interface KeystrokeRecord {
  expected: string;
  actual: string;
  correct: boolean;
  timestamp: number;
  /** Milliseconds elapsed since the previous accepted keypress (0 for first character). */
  latencyMs: number;
  /** Previous expected character if consecutive (for bigram analysis). */
  prevKey: string | null;
  /** True only on the first keypress attempt at a cursor position (false on Strict Mode mistake corrections). */
  isFirstAttempt?: boolean;
}

export interface AggregateKeyStat {
  key: string;
  attempts: number;
  correct: number;
  errors: number;
  totalLatencyMs: number;
  /** Number of clean, error-free latency samples (excludes index 0, mistake retries, and outliers > 3000ms). */
  latencySamples: number;
}

export interface AggregateBigramStat {
  bigram: string;
  from: string;
  to: string;
  samples: number;
  totalLatencyMs: number;
  errors: number;
}

export interface KeyDiagnostic {
  key: string;
  finger: FingerId;
  fingerLabel: string;
  avgLatencyMs: number;
  errorRate: number;
  errors: number;
  attempts: number;
  tier: KeyHeatmapTier;
}

export type BigramSignalType =
  | 'smooth'
  | 'cross-hand-hesitation'
  | 'same-finger-sfb'
  | 'suspected-finger-hop';

export interface BigramDiagnostic {
  bigram: string;
  from: string;
  to: string;
  fromFinger: FingerId;
  toFinger: FingerId;
  fingerPairLabel: string;
  avgLatencyMs: number;
  samples: number;
  errors: number;
  signal: BigramSignalType;
  signalLabel: string;
  suspectedHop: boolean;
  hopReason: string | null;
}

export interface FingerProficiency {
  finger: FingerId;
  label: string;
  shortLabel: string;
  hand: HandSide;
  isRehabFocus: boolean;
  attempts: number;
  errors: number;
  accuracy: number;
  avgLatencyMs: number;
  tier: KeyHeatmapTier;
}

export interface RoundSummary {
  id: string;
  timestamp: number;
  mode: DrillMode;
  wordCount: number;
  strictMode: boolean;
  durationMs: number;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  totalKeystrokes: number;
  errorCount: number;
  medianLatencyMs: number;
  rhythmSdMs: number;
  rehabTargetAccuracy: number | null;
  slowestKeys: KeyDiagnostic[];
  slowestBigrams: BigramDiagnostic[];
  roundKeyStats: Record<string, AggregateKeyStat>;
  topBottleneckBigram: string | null;
}

export interface PersistentStats {
  version: 1;
  keyStats: Record<string, AggregateKeyStat>;
  bigramStats: Record<string, AggregateBigramStat>;
  history: RoundSummary[];
}

export type HintMode = 'full' | 'compact' | 'off';

export interface UserSettings {
  mode: DrillMode;
  wordCount: 15 | 25 | 40;
  strictMode: boolean;
  hintMode: HintMode;
  language: AppLanguage;
  polishDiacritics: boolean;
}

export interface DrillPackResult {
  text: string;
  tokens: string[];
  mode: DrillMode;
  focusLabel: string;
  targetKeys: string[];
  usedAdaptiveFallback?: boolean;
}

export interface RehabBlockDef {
  id: string;
  mode: DrillMode;
  label: string;
  durationSec: number;
  postureReminder: string;
}

export interface RehabDayPlan {
  day: number;
  hintsDefaultOn: boolean;
  phaseLabel: string;
  blocks: RehabBlockDef[];
}

export interface DayBaselineSnapshot {
  capturedAt: number;
  accuracy: number;
  wpm: number;
  medianLatencyMs: number;
  slowestKeys: KeyDiagnostic[];
  slowestBigrams: BigramDiagnostic[];
}

export interface DailySessionSummary {
  day: number;
  completedAt: number;
  activeTypingMs: number;
  accuracy: number;
  targetMet: boolean;
  wpm: number;
  medianLatencyMs: number;
  totalKeystrokes: number;
  errorCount: number;
  completedBlocks: number;
  totalBlocks: number;
  slowestKeys: KeyDiagnostic[];
  slowestBigrams: BigramDiagnostic[];
  sessionKeyStats: Record<string, AggregateKeyStat>;
  sessionBigramStats: Record<string, AggregateBigramStat>;
  capturedDay1Baseline: boolean;
}

export interface CompletedDayRecord {
  day: number;
  completedAt: number;
  activeTypingMs: number;
  accuracy: number;
  targetMet: boolean;
  wpm: number;
}

export interface DailyRehabProgress {
  version: 1;
  selectedDay: number;
  completedDays: Record<number, CompletedDayRecord>;
  day1Baseline: DayBaselineSnapshot | null;
}

