import test from 'node:test';
import assert from 'node:assert/strict';
import { REHAB_SCHEDULE, formatCountdown, getDayPlan } from '../data/rehabSchedule';
import {
  IDLE_AUTOPAUSE_MS,
  advanceToNextBlock,
  buildBaselineComparison,
  buildDailySessionSummary,
  createDailySession,
  createDay1BaselineSnapshot,
  finishCurrentBlock,
  isAtGracefulWordBoundary,
  recordDailyKeypress,
  resolveDailyInitialHintMode,
  tickDailySession,
  toggleDailyPause,
} from './dailySession';
import { parseStoredHintMode } from '../utils/storage';
import { resolveInlineHudState } from '../components/InlineFingerHud';
import type { KeystrokeRecord } from '../types/typing';

test('14-day schedule matches exact modes, durations, and hint defaults', () => {
  assert.equal(REHAB_SCHEDULE.length, 14);

  // Days 1-2: Hints ON, 2m Mode 3 -> 5m Mode 1 -> 5m Mode 2
  const d1 = getDayPlan(1);
  assert.equal(d1.hintsDefaultOn, true);
  assert.deepEqual(
    d1.blocks.map((b) => [b.mode, b.durationSec]),
    [
      ['balanced-rehab', 120],
      ['left-reanchor', 300],
      ['right-anti-index', 300],
    ]
  );

  // Days 3-5: Hints ON, 3m Mode 1 -> 7m Mode 2 -> 5m Mode 3
  const d4 = getDayPlan(4);
  assert.equal(d4.hintsDefaultOn, true);
  assert.deepEqual(
    d4.blocks.map((b) => [b.mode, b.durationSec]),
    [
      ['left-reanchor', 180],
      ['right-anti-index', 420],
      ['balanced-rehab', 300],
    ]
  );

  // Days 6-7: Hints ON, 3m Mode 2 -> 7m Mode 4 -> 5m Mode 3
  const d7 = getDayPlan(7);
  assert.equal(d7.hintsDefaultOn, true);
  assert.deepEqual(
    d7.blocks.map((b) => [b.mode, b.durationSec]),
    [
      ['right-anti-index', 180],
      ['adaptive-weakness', 420],
      ['balanced-rehab', 300],
    ]
  );

  // Days 8-10: Hints OFF, 2m Mode 1 -> 6m Mode 2 -> 7m Mode 4
  const d8 = getDayPlan(8);
  assert.equal(d8.hintsDefaultOn, false);
  assert.deepEqual(
    d8.blocks.map((b) => [b.mode, b.durationSec]),
    [
      ['left-reanchor', 120],
      ['right-anti-index', 360],
      ['adaptive-weakness', 420],
    ]
  );

  // Days 11-12: Hints OFF, 4m Mode 2 -> 6m Mode 3 -> 5m Mode 4
  const d11 = getDayPlan(11);
  assert.equal(d11.hintsDefaultOn, false);
  assert.deepEqual(
    d11.blocks.map((b) => [b.mode, b.durationSec]),
    [
      ['right-anti-index', 240],
      ['balanced-rehab', 360],
      ['adaptive-weakness', 300],
    ]
  );

  // Days 13-14: Hints OFF, 1.5m Mode 1 -> 1.5m Mode 2 -> 7m Mode 3 -> 5m Mode 4
  const d14 = getDayPlan(14);
  assert.equal(d14.hintsDefaultOn, false);
  assert.deepEqual(
    d14.blocks.map((b) => [b.mode, b.durationSec]),
    [
      ['left-reanchor', 90],
      ['right-anti-index', 90],
      ['balanced-rehab', 420],
      ['adaptive-weakness', 300],
    ]
  );
});

test('Timer waits for first keypress, counts down, and auto-pauses after 10s inactivity', () => {
  let state = createDailySession(1);
  assert.equal(state.timerStatus, 'waiting-first-key');
  assert.equal(formatCountdown(state.remainingMs), '02:00');

  // Ticking before first keypress does NOT burn time
  state = tickDailySession(state, 5000, 10000);
  assert.equal(state.remainingMs, 120_000);
  assert.equal(state.activeTypingMs, 0);

  // First keypress starts countdown
  const rec: KeystrokeRecord = {
    expected: 'a',
    actual: 'a',
    correct: true,
    timestamp: 10000,
    latencyMs: 0,
    prevKey: null,
  };
  state = recordDailyKeypress(state, rec, 10000);
  assert.equal(state.timerStatus, 'running');

  // Tick 3 seconds forward while active
  state = tickDailySession(state, 3000, 13000);
  assert.equal(state.remainingMs, 117_000);
  assert.equal(state.activeTypingMs, 3000);

  // 10 seconds without keypress -> auto-pauses without burning timer
  state = tickDailySession(state, 250, 10000 + IDLE_AUTOPAUSE_MS);
  assert.equal(state.timerStatus, 'paused-idle');
  assert.equal(state.remainingMs, 117_000);

  // Manual resume / next keypress resumes timer
  state = toggleDailyPause(state, 25000);
  assert.equal(state.timerStatus, 'running');
});

test('Block reaching 0:00 enters finishing-word and respects word boundary before transitioning', () => {
  let state = createDailySession(1);
  const rec: KeystrokeRecord = {
    expected: 'f',
    actual: 'f',
    correct: true,
    timestamp: 1000,
    latencyMs: 0,
    prevKey: null,
  };
  state = recordDailyKeypress(state, rec, 1000);
  state = tickDailySession(state, 120_000, 2000);

  assert.equal(state.remainingMs, 0);
  assert.equal(state.timerStatus, 'finishing-word');
  assert.equal(state.phase, 'active');

  // Mid-word "fast safe" at cursor 2 ('s') is NOT a word boundary
  assert.equal(isAtGracefulWordBoundary('fast safe', 2), false);
  // Finishing "fast" at cursor 4 (next char is ' ') IS a word boundary
  assert.equal(isAtGracefulWordBoundary('fast safe', 4), true);

  state = finishCurrentBlock(state, true);
  assert.equal(state.phase, 'block-transition');
  assert.equal(state.completedBlocks, 1);

  state = advanceToNextBlock(state);
  assert.equal(state.phase, 'active');
  assert.equal(state.blockIndex, 1);
  assert.equal(state.remainingMs, 300_000);
  assert.equal(state.timerStatus, 'waiting-first-key');
});

test('Day 1 baseline snapshot and Day 7 side-by-side comparison compute exact latency deltas', () => {
  let day1 = createDailySession(1);
  const day1Records: KeystrokeRecord[] = [
    { expected: 'j', actual: 'j', correct: true, timestamp: 1000, latencyMs: 0, prevKey: null },
    { expected: 'l', actual: 'l', correct: true, timestamp: 1320, latencyMs: 320, prevKey: 'j' },
    { expected: 'o', actual: 'o', correct: true, timestamp: 1600, latencyMs: 280, prevKey: 'l' },
  ];
  for (const r of day1Records) {
    day1 = recordDailyKeypress(day1, r, r.timestamp);
  }
  day1 = { ...day1, activeTypingMs: 12000, completedBlocks: 3 };
  const day1Summary = buildDailySessionSummary(day1, 2000);
  assert.equal(day1Summary.capturedDay1Baseline, true);
  assert.equal(day1Summary.targetMet, true);

  const baseline = createDay1BaselineSnapshot(day1Summary);
  assert.equal(baseline.slowestKeys[0].key, 'l');
  assert.equal(baseline.slowestBigrams[0].bigram, 'j->l');

  // Day 7: user improved latency on 'l' from 320ms to 210ms (-110ms)
  let day7 = createDailySession(7);
  const day7Records: KeystrokeRecord[] = [
    { expected: 'j', actual: 'j', correct: true, timestamp: 5000, latencyMs: 0, prevKey: null },
    { expected: 'l', actual: 'l', correct: true, timestamp: 5210, latencyMs: 210, prevKey: 'j' },
    { expected: 'o', actual: 'o', correct: true, timestamp: 5400, latencyMs: 190, prevKey: 'l' },
  ];
  for (const r of day7Records) {
    day7 = recordDailyKeypress(day7, r, r.timestamp);
  }
  const day7Summary = buildDailySessionSummary(day7, 6000);
  const comparison = buildBaselineComparison(
    baseline,
    day7Summary.sessionKeyStats,
    day7Summary.sessionBigramStats
  );

  const lRow = comparison.keys.find((k) => k.key === 'l');
  assert.ok(lRow);
  assert.equal(lRow.baselineAvgMs, 320);
  assert.equal(lRow.currentAvgMs, 210);
  assert.equal(lRow.deltaMs, -110);

  const jlRow = comparison.bigrams.find((b) => b.bigram === 'j->l');
  assert.ok(jlRow);
  assert.equal(jlRow.deltaMs, -110);
});

test('3-state HintMode storage migration and Daily Rehab Days 1-7 vs Days 8-14 defaults', () => {
  // Storage parsing + legacy migration
  assert.equal(parseStoredHintMode('compact', undefined), 'compact');
  assert.equal(parseStoredHintMode('off', true), 'off');
  assert.equal(parseStoredHintMode(undefined, true), 'full');
  assert.equal(parseStoredHintMode(undefined, false), 'off');
  assert.equal(parseStoredHintMode('invalid', undefined), 'full');

  // Days 1-7: Full by default, or user preferred non-Off mode (Compact)
  assert.equal(resolveDailyInitialHintMode(true, 'full'), 'full');
  assert.equal(resolveDailyInitialHintMode(true, 'compact'), 'compact');
  assert.equal(resolveDailyInitialHintMode(true, 'off'), 'full');
  assert.equal(createDailySession(1, 'compact').hintMode, 'compact');
  assert.equal(createDailySession(3, 'off').hintMode, 'full');

  // Days 8-14: Always Off by default regardless of user preference
  assert.equal(resolveDailyInitialHintMode(false, 'full'), 'off');
  assert.equal(resolveDailyInitialHintMode(false, 'compact'), 'off');
  assert.equal(createDailySession(8, 'full').hintMode, 'off');
  assert.equal(createDailySession(14, 'compact').hintMode, 'off');
});

test('InlineFingerHud resolves exact finger and thumb highlights including Polish AltGr chords', () => {
  // Normal left-pinky key
  assert.deepEqual(resolveInlineHudState('a'), {
    activeFinger: 'left-pinky',
    highlightLeftThumb: false,
    highlightRightThumb: false,
    isPolishDiacriticChord: false,
  });

  // Spacebar highlights thumbs
  assert.deepEqual(resolveInlineHudState(' '), {
    activeFinger: 'thumb',
    highlightLeftThumb: true,
    highlightRightThumb: true,
    isPolishDiacriticChord: false,
  });

  // Polish diacritic highlights BOTH target finger AND right thumb
  assert.deepEqual(resolveInlineHudState('ł'), {
    activeFinger: 'right-ring',
    highlightLeftThumb: false,
    highlightRightThumb: true,
    isPolishDiacriticChord: true,
  });

  assert.deepEqual(resolveInlineHudState('ą'), {
    activeFinger: 'left-pinky',
    highlightLeftThumb: false,
    highlightRightThumb: true,
    isPolishDiacriticChord: true,
  });

  assert.deepEqual(resolveInlineHudState('ź'), {
    activeFinger: 'left-ring',
    highlightLeftThumb: false,
    highlightRightThumb: true,
    isPolishDiacriticChord: true,
  });
});

