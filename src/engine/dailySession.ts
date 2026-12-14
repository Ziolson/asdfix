import { getDayPlan } from '../data/rehabSchedule';
import {
  aggregateRoundStats,
  buildBigramDiagnostics,
  buildKeyDiagnostics,
  computeAccuracy,
  computeMedian,
  computeWpm,
  isCleanLatencyRecord,
} from './metricsEngine';
import type {
  AggregateBigramStat,
  AggregateKeyStat,
  DailySessionSummary,
  DayBaselineSnapshot,
  HintMode,
  KeystrokeRecord,
  RehabBlockDef,
  RehabDayPlan,
} from '../types/typing';

export const IDLE_AUTOPAUSE_MS = 10_000;
export const ACCURACY_TARGET_PCT = 96;

export type DailyTimerStatus =
  | 'waiting-first-key'
  | 'running'
  | 'paused-manual'
  | 'paused-idle'
  | 'finishing-word';

export type DailySessionPhase = 'active' | 'block-transition' | 'session-summary';

export interface DailySessionState {
  day: number;
  plan: RehabDayPlan;
  blockIndex: number;
  phase: DailySessionPhase;
  remainingMs: number;
  timerStatus: DailyTimerStatus;
  lastKeypressWallAt: number | null;
  activeTypingMs: number;
  hintMode: HintMode;
  sessionRecords: KeystrokeRecord[];
  completedBlocks: number;
}

/**
 * Resolves the initial 3-state HintMode when starting a Daily Rehab day:
 * - Days 1–7 (hintsDefaultOn = true): respects user's preferred non-Off mode ('full' or 'compact'), defaulting to 'full'.
 * - Days 8–14 (hintsDefaultOn = false): always starts in 'off' (blind muscle memory phase), toggleable if stuck.
 */
export function resolveDailyInitialHintMode(
  hintsDefaultOn: boolean,
  userPreferredHintMode: HintMode = 'full'
): HintMode {
  if (!hintsDefaultOn) return 'off';
  return userPreferredHintMode === 'compact' ? 'compact' : 'full';
}

export function createDailySession(
  day: number,
  userPreferredHintMode: HintMode = 'full'
): DailySessionState {
  const plan = getDayPlan(day);
  const firstBlock = plan.blocks[0];
  return {
    day: plan.day,
    plan,
    blockIndex: 0,
    phase: 'active',
    remainingMs: firstBlock.durationSec * 1000,
    timerStatus: 'waiting-first-key',
    lastKeypressWallAt: null,
    activeTypingMs: 0,
    hintMode: resolveDailyInitialHintMode(plan.hintsDefaultOn, userPreferredHintMode),
    sessionRecords: [],
    completedBlocks: 0,
  };
}

export function getCurrentBlock(state: DailySessionState): RehabBlockDef {
  return state.plan.blocks[state.blockIndex];
}

export function getNextBlock(state: DailySessionState): RehabBlockDef | null {
  return state.plan.blocks[state.blockIndex + 1] ?? null;
}

export function recordDailyKeypress(
  state: DailySessionState,
  record: KeystrokeRecord,
  wallNow: number
): DailySessionState {
  if (state.phase !== 'active') return state;

  let nextTimerStatus = state.timerStatus;
  if (
    state.timerStatus === 'waiting-first-key' ||
    state.timerStatus === 'paused-idle' ||
    state.timerStatus === 'paused-manual'
  ) {
    nextTimerStatus = state.remainingMs > 0 ? 'running' : 'finishing-word';
  }

  return {
    ...state,
    timerStatus: nextTimerStatus,
    lastKeypressWallAt: wallNow,
    sessionRecords: [...state.sessionRecords, record],
  };
}

export function tickDailySession(
  state: DailySessionState,
  deltaMs: number,
  wallNow: number
): DailySessionState {
  if (state.phase !== 'active' || state.timerStatus !== 'running') {
    return state;
  }

  // Auto-pause after 10 seconds of typing inactivity
  if (
    state.lastKeypressWallAt !== null &&
    wallNow - state.lastKeypressWallAt >= IDLE_AUTOPAUSE_MS
  ) {
    return {
      ...state,
      timerStatus: 'paused-idle',
    };
  }

  const safeDelta = Math.max(0, deltaMs);
  const nextRemaining = Math.max(0, state.remainingMs - safeDelta);
  const consumed = state.remainingMs - nextRemaining;

  return {
    ...state,
    remainingMs: nextRemaining,
    activeTypingMs: state.activeTypingMs + consumed,
    timerStatus: nextRemaining === 0 ? 'finishing-word' : 'running',
  };
}

export function toggleDailyPause(
  state: DailySessionState,
  wallNow: number
): DailySessionState {
  if (state.phase !== 'active') return state;
  if (state.timerStatus === 'running') {
    return { ...state, timerStatus: 'paused-manual' };
  }
  if (state.timerStatus === 'paused-manual' || state.timerStatus === 'paused-idle') {
    return {
      ...state,
      timerStatus: state.remainingMs > 0 ? 'running' : 'finishing-word',
      lastKeypressWallAt: wallNow,
    };
  }
  return state;
}

/**
 * Checks whether a block whose timer hit 0:00 should gracefully finish now
 * (i.e. the user just completed a word or the prompt, rather than cutting mid-word).
 */
export function isAtGracefulWordBoundary(prompt: string, cursor: number): boolean {
  if (cursor >= prompt.length) return true;
  if (cursor <= 0) return false;
  // Just typed the last character of a word (next char is a space), or just typed a space
  return prompt[cursor] === ' ' || prompt[cursor - 1] === ' ';
}

export function finishCurrentBlock(
  state: DailySessionState,
  countedAsCompleted = true
): DailySessionState {
  const nextCompleted = state.completedBlocks + (countedAsCompleted ? 1 : 0);
  const hasMoreBlocks = state.blockIndex + 1 < state.plan.blocks.length;

  if (hasMoreBlocks) {
    return {
      ...state,
      phase: 'block-transition',
      completedBlocks: nextCompleted,
      remainingMs: 0,
      timerStatus: 'waiting-first-key',
      lastKeypressWallAt: null,
    };
  }

  return {
    ...state,
    phase: 'session-summary',
    completedBlocks: nextCompleted,
    remainingMs: 0,
    timerStatus: 'waiting-first-key',
    lastKeypressWallAt: null,
  };
}

export function advanceToNextBlock(state: DailySessionState): DailySessionState {
  const nextIdx = state.blockIndex + 1;
  if (nextIdx >= state.plan.blocks.length) {
    return {
      ...state,
      phase: 'session-summary',
    };
  }

  const nextBlock = state.plan.blocks[nextIdx];
  return {
    ...state,
    blockIndex: nextIdx,
    phase: 'active',
    remainingMs: nextBlock.durationSec * 1000,
    timerStatus: 'waiting-first-key',
    lastKeypressWallAt: null,
  };
}

export function getOverallSessionProgress(state: DailySessionState): number {
  const totalSec = state.plan.blocks.reduce((sum, b) => sum + b.durationSec, 0);
  if (totalSec <= 0) return 0;

  let elapsedSec = 0;
  for (let i = 0; i < state.blockIndex; i++) {
    elapsedSec += state.plan.blocks[i].durationSec;
  }

  if (state.phase === 'session-summary') {
    return 100;
  }
  if (state.phase === 'block-transition') {
    elapsedSec += state.plan.blocks[state.blockIndex].durationSec;
  } else {
    const curBlockSec = state.plan.blocks[state.blockIndex].durationSec;
    elapsedSec += Math.max(0, curBlockSec - state.remainingMs / 1000);
  }

  return Math.min(100, Math.max(0, (elapsedSec / totalSec) * 100));
}

export function buildDailySessionSummary(
  state: DailySessionState,
  completedAt: number
): DailySessionSummary {
  const records = state.sessionRecords;
  const totalKeystrokes = records.length;
  const correctKeystrokes = records.filter((r) => r.correct).length;
  const errorCount = totalKeystrokes - correctKeystrokes;
  const accuracy = computeAccuracy(correctKeystrokes, totalKeystrokes);

  const validLatencies = records
    .filter(isCleanLatencyRecord)
    .map((r) => r.latencyMs);

  const { keyStats, bigramStats } = aggregateRoundStats(records);
  const slowestKeys = buildKeyDiagnostics(keyStats, 5);
  const slowestBigrams = buildBigramDiagnostics(bigramStats, 5);

  const effectiveDurationMs =
    state.activeTypingMs > 0
      ? state.activeTypingMs
      : records.length >= 2
      ? Math.max(1000, records[records.length - 1].timestamp - records[0].timestamp)
      : 0;

  return {
    day: state.day,
    completedAt,
    activeTypingMs: state.activeTypingMs,
    accuracy,
    targetMet: totalKeystrokes > 0 && accuracy >= ACCURACY_TARGET_PCT,
    wpm: computeWpm(correctKeystrokes, effectiveDurationMs),
    medianLatencyMs: computeMedian(validLatencies),
    totalKeystrokes,
    errorCount,
    completedBlocks: state.completedBlocks,
    totalBlocks: state.plan.blocks.length,
    slowestKeys,
    slowestBigrams,
    sessionKeyStats: keyStats,
    sessionBigramStats: bigramStats,
    capturedDay1Baseline: state.day === 1,
  };
}

export function createDay1BaselineSnapshot(
  summary: DailySessionSummary
): DayBaselineSnapshot {
  return {
    capturedAt: summary.completedAt,
    accuracy: summary.accuracy,
    wpm: summary.wpm,
    medianLatencyMs: summary.medianLatencyMs,
    slowestKeys: summary.slowestKeys,
    slowestBigrams: summary.slowestBigrams,
  };
}

export interface KeyBaselineComparisonRow {
  key: string;
  fingerLabel: string;
  baselineAvgMs: number;
  currentAvgMs: number | null;
  deltaMs: number | null;
  baselineErrorRate: number;
  currentErrorRate: number | null;
}

export interface BigramBaselineComparisonRow {
  bigram: string;
  from: string;
  to: string;
  fingerPairLabel: string;
  baselineAvgMs: number;
  currentAvgMs: number | null;
  deltaMs: number | null;
}

/**
 * Compares Day 1 baseline top 5 slowest keys & bigrams side-by-side against
 * today's session stats (falling back to cumulative stats if a specific key/bigram
 * wasn't encountered in today's session).
 */
export function buildBaselineComparison(
  baseline: DayBaselineSnapshot,
  sessionKeyStats: Record<string, AggregateKeyStat>,
  sessionBigramStats: Record<string, AggregateBigramStat>,
  cumulativeKeyStats: Record<string, AggregateKeyStat> = {},
  cumulativeBigramStats: Record<string, AggregateBigramStat> = {}
): {
  keys: KeyBaselineComparisonRow[];
  bigrams: BigramBaselineComparisonRow[];
} {
  const keys: KeyBaselineComparisonRow[] = baseline.slowestKeys.map((bk) => {
    const stat = sessionKeyStats[bk.key] ?? cumulativeKeyStats[bk.key];
    const currentAvgMs =
      stat && stat.latencySamples > 0
        ? Math.round(stat.totalLatencyMs / stat.latencySamples)
        : null;
    const currentErrorRate =
      stat && stat.attempts > 0
        ? Math.round((stat.errors / stat.attempts) * 1000) / 10
        : null;

    return {
      key: bk.key,
      fingerLabel: bk.fingerLabel,
      baselineAvgMs: bk.avgLatencyMs,
      currentAvgMs,
      deltaMs: currentAvgMs !== null ? currentAvgMs - bk.avgLatencyMs : null,
      baselineErrorRate: bk.errorRate,
      currentErrorRate,
    };
  });

  const bigrams: BigramBaselineComparisonRow[] = baseline.slowestBigrams.map((bb) => {
    const stat = sessionBigramStats[bb.bigram] ?? cumulativeBigramStats[bb.bigram];
    const currentAvgMs =
      stat && stat.samples > 0
        ? Math.round(stat.totalLatencyMs / stat.samples)
        : null;

    return {
      bigram: bb.bigram,
      from: bb.from,
      to: bb.to,
      fingerPairLabel: bb.fingerPairLabel,
      baselineAvgMs: bb.avgLatencyMs,
      currentAvgMs,
      deltaMs: currentAvgMs !== null ? currentAvgMs - bb.avgLatencyMs : null,
    };
  });

  return { keys, bigrams };
}
