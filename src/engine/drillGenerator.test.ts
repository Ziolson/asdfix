import test from 'node:test';
import assert from 'node:assert/strict';
import { generateDrill, rankWeakKeys } from './drillGenerator';
import {
  POLISH_DIACRITIC_REGEX,
  PL_LEFT_REANCHOR_PATTERNS_PLAIN,
  PL_LEFT_REANCHOR_PATTERNS_DIACRITICS,
  PL_LEFT_REANCHOR_WORDS_PLAIN,
  PL_LEFT_REANCHOR_WORDS_DIACRITICS,
  PL_RIGHT_ANTI_INDEX_PATTERNS_PLAIN,
  PL_RIGHT_ANTI_INDEX_PATTERNS_DIACRITICS,
  PL_RIGHT_ANTI_INDEX_WORDS_PLAIN,
  PL_RIGHT_ANTI_INDEX_WORDS_DIACRITICS,
  PL_BALANCED_WORDS_PLAIN,
  PL_BALANCED_WORDS_DIACRITICS,
  PL_ADAPTIVE_LEXICON_PLAIN,
} from '../data/polishWords';
import type { AggregateKeyStat, DrillMode } from '../types/typing';

function createSeededRng(seed = 42): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test('Left Re-anchor drill emphasizes left pinky (a, q, z) and f anchor', () => {
  const drill = generateDrill('left-reanchor', 25, {}, createSeededRng(1));
  assert.equal(drill.tokens.length, 25);
  assert.equal(drill.text, drill.tokens.join(' '));
  const leftPinkyCount = [...drill.text].filter((c) => 'aqz'.includes(c)).length;
  assert.ok(leftPinkyCount >= 18, `Expected heavy left pinky usage, got ${leftPinkyCount}`);
});

test('Right Anti-Index drill emphasizes index-to-outer rolls and right-hand words', () => {
  const drill = generateDrill('right-anti-index', 25, {}, createSeededRng(2));
  assert.equal(drill.tokens.length, 25);
  const outerCount = [...drill.text].filter((c) => 'kl;iop,.'.includes(c)).length;
  assert.ok(outerCount >= 30, `Expected heavy right-outer key usage, got ${outerCount}`);
});

test('Balanced Rehab drill produces requested word count of real words', () => {
  const drill = generateDrill('balanced-rehab', 15, {}, createSeededRng(3));
  assert.equal(drill.tokens.length, 15);
  assert.ok(drill.tokens.every((w) => /^[a-z]+$/.test(w)));
});

test('Adaptive Weakness mode falls back cleanly when no history exists', () => {
  const drill = generateDrill('adaptive-weakness', 15, {}, createSeededRng(4));
  assert.equal(drill.tokens.length, 15);
  assert.equal(drill.usedAdaptiveFallback, true);
});

test('Adaptive Weakness mode ranks slowest/error-prone keys and targets them', () => {
  const stats: Record<string, AggregateKeyStat> = {
    a: { key: 'a', attempts: 20, correct: 20, errors: 0, totalLatencyMs: 2200, latencySamples: 20 },
    f: { key: 'f', attempts: 20, correct: 20, errors: 0, totalLatencyMs: 2100, latencySamples: 20 },
    p: { key: 'p', attempts: 10, correct: 6, errors: 4, totalLatencyMs: 3200, latencySamples: 10 },
    z: { key: 'z', attempts: 10, correct: 7, errors: 3, totalLatencyMs: 2900, latencySamples: 10 },
    l: { key: 'l', attempts: 10, correct: 8, errors: 2, totalLatencyMs: 2800, latencySamples: 10 },
  };

  const weak = rankWeakKeys(stats, 3);
  assert.deepEqual(weak, ['p', 'z', 'l']);

  const drill = generateDrill('adaptive-weakness', 20, stats, createSeededRng(5));
  assert.equal(drill.usedAdaptiveFallback, false);
  const targetHits = drill.tokens.filter((t) => [...t].some((ch) => weak.includes(ch))).length;
  assert.ok(targetHits >= 16, `Expected adaptive drill tokens to target weak keys, got ${targetHits}/20`);
});

test('Polish word banks strictly separate naturally diacritic-free words from diacritic words', () => {
  const plainBanks = [
    PL_LEFT_REANCHOR_PATTERNS_PLAIN,
    PL_LEFT_REANCHOR_WORDS_PLAIN,
    PL_RIGHT_ANTI_INDEX_PATTERNS_PLAIN,
    PL_RIGHT_ANTI_INDEX_WORDS_PLAIN,
    PL_BALANCED_WORDS_PLAIN,
    PL_ADAPTIVE_LEXICON_PLAIN,
  ];
  for (const bank of plainBanks) {
    for (const token of bank) {
      assert.equal(
        POLISH_DIACRITIC_REGEX.test(token),
        false,
        `Plain Polish bank must not contain diacritics: "${token}"`
      );
    }
  }

  const diacriticBanks = [
    PL_LEFT_REANCHOR_PATTERNS_DIACRITICS,
    PL_LEFT_REANCHOR_WORDS_DIACRITICS,
    PL_RIGHT_ANTI_INDEX_PATTERNS_DIACRITICS,
    PL_RIGHT_ANTI_INDEX_WORDS_DIACRITICS,
    PL_BALANCED_WORDS_DIACRITICS,
  ];
  for (const bank of diacriticBanks) {
    for (const token of bank) {
      assert.equal(
        POLISH_DIACRITIC_REGEX.test(token),
        true,
        `Diacritic Polish bank must contain authentic diacritics: "${token}"`
      );
    }
  }
});

test('Polish drills with diacritics OFF produce zero diacritics across all 4 modes', () => {
  const modes: DrillMode[] = ['left-reanchor', 'right-anti-index', 'balanced-rehab', 'adaptive-weakness'];
  const statsWithDiacritics: Record<string, AggregateKeyStat> = {
    ł: { key: 'ł', attempts: 12, correct: 6, errors: 6, totalLatencyMs: 4200, latencySamples: 12 },
    ą: { key: 'ą', attempts: 10, correct: 6, errors: 4, totalLatencyMs: 3600, latencySamples: 10 },
    a: { key: 'a', attempts: 20, correct: 20, errors: 0, totalLatencyMs: 2000, latencySamples: 20 },
  };

  for (const mode of modes) {
    const drill = generateDrill(mode, 30, statsWithDiacritics, createSeededRng(101), {
      language: 'pl',
      polishDiacritics: false,
    });
    assert.equal(drill.tokens.length, 30);
    assert.equal(
      POLISH_DIACRITIC_REGEX.test(drill.text),
      false,
      `PL mode "${mode}" with diacritics OFF must not emit diacritics: ${drill.text}`
    );
  }
});

test('Polish drills with diacritics ON include authentic Polish diacritics and Adaptive mode targets them', () => {
  const modes: DrillMode[] = ['left-reanchor', 'right-anti-index', 'balanced-rehab'];
  for (const mode of modes) {
    const drill = generateDrill(mode, 30, {}, createSeededRng(202), {
      language: 'pl',
      polishDiacritics: true,
    });
    assert.equal(drill.tokens.length, 30);
    assert.equal(
      POLISH_DIACRITIC_REGEX.test(drill.text),
      true,
      `PL mode "${mode}" with diacritics ON should include Polish diacritics`
    );
  }

  const weakDiacriticStats: Record<string, AggregateKeyStat> = {
    a: { key: 'a', attempts: 20, correct: 20, errors: 0, totalLatencyMs: 2000, latencySamples: 20 },
    f: { key: 'f', attempts: 20, correct: 20, errors: 0, totalLatencyMs: 2000, latencySamples: 20 },
    ł: { key: 'ł', attempts: 12, correct: 7, errors: 5, totalLatencyMs: 4000, latencySamples: 12 },
    ó: { key: 'ó', attempts: 12, correct: 8, errors: 4, totalLatencyMs: 3600, latencySamples: 12 },
  };
  const adaptive = generateDrill('adaptive-weakness', 25, weakDiacriticStats, createSeededRng(303), {
    language: 'pl',
    polishDiacritics: true,
  });
  assert.equal(adaptive.usedAdaptiveFallback, false);
  const diacriticTargetHits = adaptive.tokens.filter((t) => t.includes('ł') || t.includes('ó')).length;
  assert.ok(
    diacriticTargetHits >= 12,
    `Expected Polish adaptive drill to target weak diacritics ł/ó, got ${diacriticTargetHits}/25`
  );
});

