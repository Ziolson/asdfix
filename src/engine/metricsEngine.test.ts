import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_VALID_LATENCY_MS,
  aggregateRoundStats,
  buildBigramDiagnostics,
  buildKeyDiagnostics,
  buildRoundSummary,
  classifyKeyTier,
  computeAccuracy,
  computeFingerProficiency,
  computeMedianSameHandRollMs,
  computeWpm,
  mergeStats,
  rollUpKeyStatsForKeyboard,
} from './metricsEngine';
import {
  POLISH_DIACRITICS,
  classifyBigramSignal,
  getFingerForKey,
} from '../data/keyboardMap';
import { createEmptyStats } from '../utils/storage';
import type { KeystrokeRecord } from '../types/typing';

test('WPM and accuracy calculations are exact', () => {
  // 50 correct chars in 10 seconds (1/6 minute) => 10 words * 6 = 60 WPM
  assert.equal(computeWpm(50, 10000), 60);
  assert.equal(computeAccuracy(95, 100), 95);
  assert.equal(computeAccuracy(0, 0), 100);
});

test('Key heatmap tier classifies fast, slow, error, and nodata accurately', () => {
  assert.equal(classifyKeyTier(0, 0, 0), 'nodata');
  assert.equal(classifyKeyTier(20, 0, 130), 'fast');
  assert.equal(classifyKeyTier(20, 1, 240), 'slow');
  assert.equal(classifyKeyTier(10, 2, 190), 'error');
});

test('Bigram signal classification follows finger anatomy and >50% median same-hand roll rule', () => {
  const medianRollMs = 140; // >50% threshold = 210ms

  // Opposite hands (L-Mid -> R-Ring): Cross-hand hesitation, NEVER suspected hop
  const crossHand = classifyBigramSignal('d', 'l', 360, medianRollMs);
  assert.equal(crossHand.signal, 'cross-hand-hesitation');
  assert.equal(crossHand.signalLabel, 'Cross-hand hesitation');
  assert.equal(crossHand.suspectedHop, false);

  // Same finger (SFB): D -> E and W -> S, NEVER suspected hop
  const sfbDE = classifyBigramSignal('d', 'e', 340, medianRollMs);
  assert.equal(sfbDE.signal, 'same-finger-sfb');
  assert.equal(sfbDE.signalLabel, 'Same-finger (SFB)');
  assert.equal(sfbDE.suspectedHop, false);

  const sfbWS = classifyBigramSignal('w', 's', 320, medianRollMs);
  assert.equal(sfbWS.signal, 'same-finger-sfb');
  assert.equal(sfbWS.suspectedHop, false);

  // Same hand, different fingers (J -> L, U -> O, H -> K, M -> .): Suspected finger-hop ONLY if > 50% above median
  for (const [a, b] of [
    ['j', 'l'],
    ['j', 'o'],
    ['u', 'o'],
    ['h', 'k'],
    ['m', '.'],
  ]) {
    const hop = classifyBigramSignal(a, b, 260, medianRollMs);
    assert.equal(hop.signal, 'suspected-finger-hop', `${a}->${b} should be suspected hop`);
    assert.equal(hop.signalLabel, 'Suspected finger-hop');
    assert.equal(hop.suspectedHop, true);

    // At 1.4x median (196ms <= 210ms), NOT a suspected hop
    const notHop = classifyBigramSignal(a, b, 196, medianRollMs);
    assert.equal(notHop.signal, 'smooth', `${a}->${b} at 1.4x median should remain smooth`);
    assert.equal(notHop.suspectedHop, false);
  }
});

test('Strict Mode recovery keystrokes do not inflate key or bigram Avg ms, while errors still count', () => {
  const records: KeystrokeRecord[] = [
    { expected: 'j', actual: 'j', correct: true, timestamp: 1000, latencyMs: 0, prevKey: null, isFirstAttempt: true },
    // Fast baseline rolls so median same-hand roll is ~130ms
    { expected: 'k', actual: 'k', correct: true, timestamp: 1120, latencyMs: 120, prevKey: 'j', isFirstAttempt: true },
    { expected: 'i', actual: 'i', correct: true, timestamp: 1250, latencyMs: 130, prevKey: 'k', isFirstAttempt: true },
    { expected: 'o', actual: 'o', correct: true, timestamp: 1380, latencyMs: 130, prevKey: 'i', isFirstAttempt: true },
    { expected: 'j', actual: 'j', correct: true, timestamp: 1510, latencyMs: 130, prevKey: 'o', isFirstAttempt: true },
    // Mistake on 'l' followed by 850ms Strict Mode recovery hit (isFirstAttempt: false) -> MUST be excluded from Avg
    { expected: 'l', actual: 'k', correct: false, timestamp: 1700, latencyMs: 190, prevKey: 'j', isFirstAttempt: true },
    { expected: 'l', actual: 'l', correct: true, timestamp: 2360, latencyMs: 850, prevKey: 'j', isFirstAttempt: false },
    { expected: ' ', actual: ' ', correct: true, timestamp: 2490, latencyMs: 130, prevKey: 'l', isFirstAttempt: true },
    // Clean first-attempt j -> l at 280ms -> ONLY this clean hit counts toward Avg
    { expected: 'j', actual: 'j', correct: true, timestamp: 2620, latencyMs: 130, prevKey: ' ', isFirstAttempt: true },
    { expected: 'l', actual: 'l', correct: true, timestamp: 2900, latencyMs: 280, prevKey: 'j', isFirstAttempt: true },
  ];

  const summary = buildRoundSummary({
    id: 'round-strict-clean',
    mode: 'right-anti-index',
    wordCount: 2,
    strictMode: true,
    promptLength: 9,
    startedAt: 1000,
    finishedAt: 2900,
    records,
  });

  assert.equal(summary.errorCount, 1);
  assert.equal(summary.totalKeystrokes, 10);

  const lKey = summary.slowestKeys.find((k) => k.key === 'l');
  assert.ok(lKey, 'Key l should appear in slowest keys');
  assert.equal(lKey.avgLatencyMs, 280, 'Recovery hit (850ms) must not inflate l average');
  assert.equal(lKey.errors, 1, 'Error count must still be recorded');

  const jlBigram = summary.slowestBigrams.find((b) => b.bigram === 'j->l');
  assert.ok(jlBigram, 'j->l should appear in slowest bigrams');
  assert.equal(jlBigram.avgLatencyMs, 280, 'Recovery hit (850ms) must not inflate j->l average');
  assert.equal(jlBigram.signal, 'suspected-finger-hop');
  assert.equal(jlBigram.suspectedHop, true);

  const merged = mergeStats(createEmptyStats(), records, summary);
  assert.equal(merged.history.length, 1);
  assert.equal(merged.keyStats['l'].errors, 1);
  assert.equal(merged.keyStats['l'].latencySamples, 1);

  const fingers = computeFingerProficiency(merged.keyStats);
  const rightRing = fingers.find((f) => f.finger === 'right-ring');
  assert.ok(rightRing);
  assert.equal(rightRing.errors, 1);
});

test('Outlier pauses > 3000ms are excluded while pauses <= 3000ms are retained', () => {
  assert.equal(MAX_VALID_LATENCY_MS, 3000);
  const records: KeystrokeRecord[] = [
    { expected: 'a', actual: 'a', correct: true, timestamp: 1000, latencyMs: 0, prevKey: null, isFirstAttempt: true },
    { expected: 'f', actual: 'f', correct: true, timestamp: 1150, latencyMs: 150, prevKey: 'a', isFirstAttempt: true },
    // Distraction pause > 3000ms on f->a
    { expected: 'a', actual: 'a', correct: true, timestamp: 5000, latencyMs: 3850, prevKey: 'f', isFirstAttempt: true },
    // Slow but valid pause <= 3000ms on a->s
    { expected: 's', actual: 's', correct: true, timestamp: 7900, latencyMs: 2900, prevKey: 'a', isFirstAttempt: true },
  ];

  const { keyStats, bigramStats } = aggregateRoundStats(records);
  assert.equal(keyStats['a'].latencySamples, 0, '>3000ms pause must be excluded');
  assert.equal(bigramStats['f->a'].samples, 0, '>3000ms bigram pause must be excluded');
  assert.equal(keyStats['s'].latencySamples, 1, '2900ms pause should be retained');
  assert.equal(keyStats['s'].totalLatencyMs, 2900);
});

test('Top 5 Slowest Bigrams and Top 5 Slowest Keys strictly sort descending by Avg ms', () => {
  const records: KeystrokeRecord[] = [
    { expected: 'a', actual: 'a', correct: true, timestamp: 1000, latencyMs: 0, prevKey: null, isFirstAttempt: true },
    // Fast rolls establishing ~120ms median same-hand roll
    { expected: 's', actual: 's', correct: true, timestamp: 1120, latencyMs: 120, prevKey: 'a', isFirstAttempt: true },
    { expected: 'd', actual: 'd', correct: true, timestamp: 1240, latencyMs: 120, prevKey: 's', isFirstAttempt: true },
    // Slow cross-hand hesitation (d -> l at 420ms, 0 errors)
    { expected: 'l', actual: 'l', correct: true, timestamp: 1660, latencyMs: 420, prevKey: 'd', isFirstAttempt: true },
    // Slow same-finger SFB (d -> e at 350ms, 0 errors)
    { expected: 'd', actual: 'd', correct: true, timestamp: 1780, latencyMs: 120, prevKey: 'l', isFirstAttempt: true },
    { expected: 'e', actual: 'e', correct: true, timestamp: 2130, latencyMs: 350, prevKey: 'd', isFirstAttempt: true },
    // Suspected finger-hop (j -> o at 260ms) WITH 3 errors on 'o' — must still sort BELOW 420ms and 350ms!
    { expected: 'j', actual: 'j', correct: true, timestamp: 2250, latencyMs: 120, prevKey: 'e', isFirstAttempt: true },
    { expected: 'o', actual: 'i', correct: false, timestamp: 2370, latencyMs: 120, prevKey: 'j', isFirstAttempt: true },
    { expected: 'o', actual: 'p', correct: false, timestamp: 2490, latencyMs: 240, prevKey: 'j', isFirstAttempt: false },
    { expected: 'o', actual: 'l', correct: false, timestamp: 2610, latencyMs: 360, prevKey: 'j', isFirstAttempt: false },
    { expected: 'o', actual: 'o', correct: true, timestamp: 2950, latencyMs: 700, prevKey: 'j', isFirstAttempt: false },
    { expected: 'j', actual: 'j', correct: true, timestamp: 3070, latencyMs: 120, prevKey: 'o', isFirstAttempt: true },
    { expected: 'o', actual: 'o', correct: true, timestamp: 3330, latencyMs: 260, prevKey: 'j', isFirstAttempt: true },
    // Another key 'q' at 310ms
    { expected: 'q', actual: 'q', correct: true, timestamp: 3640, latencyMs: 310, prevKey: 'o', isFirstAttempt: true },
  ];

  const { keyStats, bigramStats } = aggregateRoundStats(records);
  assert.equal(computeMedianSameHandRollMs(bigramStats), 120);

  const topBigrams = buildBigramDiagnostics(bigramStats, 5);
  for (let i = 1; i < topBigrams.length; i++) {
    assert.ok(
      topBigrams[i - 1].avgLatencyMs >= topBigrams[i].avgLatencyMs,
      `Bigrams must be strictly sorted descending by Avg: ${topBigrams[i - 1].avgLatencyMs} < ${topBigrams[i].avgLatencyMs}`
    );
  }
  assert.equal(topBigrams[0].bigram, 'd->l');
  assert.equal(topBigrams[0].signal, 'cross-hand-hesitation');
  assert.equal(topBigrams[1].bigram, 'd->e');
  assert.equal(topBigrams[1].signal, 'same-finger-sfb');
  assert.equal(topBigrams[2].bigram, 'o->q');
  assert.equal(topBigrams[2].signal, 'cross-hand-hesitation');
  assert.equal(topBigrams[3].bigram, 'j->o');
  assert.equal(topBigrams[3].signal, 'suspected-finger-hop');

  const topKeys = buildKeyDiagnostics(keyStats, 5);
  for (let i = 1; i < topKeys.length; i++) {
    assert.ok(
      topKeys[i - 1].avgLatencyMs >= topKeys[i].avgLatencyMs,
      `Keys must be strictly sorted descending by Avg: ${topKeys[i - 1].avgLatencyMs} < ${topKeys[i].avgLatencyMs}`
    );
  }
  assert.equal(topKeys[0].key, 'l');
  assert.equal(topKeys[0].avgLatencyMs, 420);
  assert.equal(topKeys[1].key, 'e');
  assert.equal(topKeys[1].avgLatencyMs, 350);
  assert.equal(topKeys[2].key, 'q');
  assert.equal(topKeys[2].avgLatencyMs, 310);
  assert.equal(topKeys[3].key, 'o');
  assert.equal(topKeys[3].avgLatencyMs, 260);
});

test('Polish Programmers diacritics map to exact base keys/fingers and roll up onto QWERTY heatmap', () => {
  const expectedMappings: Array<[string, string, string]> = [
    ['ą', 'a', 'left-pinky'],
    ['ć', 'c', 'left-middle'],
    ['ę', 'e', 'left-middle'],
    ['ł', 'l', 'right-ring'],
    ['ń', 'n', 'right-index'],
    ['ó', 'o', 'right-ring'],
    ['ś', 's', 'left-ring'],
    ['ź', 'x', 'left-ring'],
    ['ż', 'z', 'left-pinky'],
  ];

  for (const [char, baseKey, finger] of expectedMappings) {
    assert.equal(POLISH_DIACRITICS[char].baseKey, baseKey);
    assert.equal(POLISH_DIACRITICS[char].finger, finger);
    assert.equal(getFingerForKey(char), finger);
  }

  const rolled = rollUpKeyStatsForKeyboard({
    l: { key: 'l', attempts: 10, correct: 9, errors: 1, totalLatencyMs: 1400, latencySamples: 10 },
    ł: { key: 'ł', attempts: 5, correct: 4, errors: 1, totalLatencyMs: 1300, latencySamples: 5 },
    ź: { key: 'ź', attempts: 4, correct: 3, errors: 1, totalLatencyMs: 1000, latencySamples: 4 },
  });

  assert.equal(rolled['l'].attempts, 15);
  assert.equal(rolled['l'].correct, 13);
  assert.equal(rolled['l'].errors, 2);
  assert.equal(rolled['l'].totalLatencyMs, 2700);
  assert.equal(rolled['l'].latencySamples, 15);
  assert.equal(rolled['x'].attempts, 4);
  assert.equal(rolled['x'].errors, 1);
  assert.equal(rolled['ł'], undefined);
  assert.equal(rolled['ź'], undefined);
});

