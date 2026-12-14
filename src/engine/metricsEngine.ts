import {
  BASE_KEY_TO_POLISH_DIACRITIC,
  FINGER_META,
  ORDERED_FINGERS,
  classifyBigramSignal,
  getBaseKeyForChar,
  getFingerForKey,
  isRehabFocusKey,
  normalizeKey,
} from '../data/keyboardMap';
import type {
  AggregateBigramStat,
  AggregateKeyStat,
  BigramDiagnostic,
  DrillMode,
  FingerProficiency,
  KeyDiagnostic,
  KeyHeatmapTier,
  KeystrokeRecord,
  PersistentStats,
  RoundSummary,
} from '../types/typing';

/** Cap single-keystroke outlier pauses (> 3000ms) so distractions do not skew averages. */
export const MAX_VALID_LATENCY_MS = 3000;

export function isCleanLatencyRecord(rec: KeystrokeRecord): boolean {
  return (
    rec.correct &&
    rec.isFirstAttempt !== false &&
    rec.latencyMs > 0 &&
    rec.latencyMs <= MAX_VALID_LATENCY_MS
  );
}

export function classifyKeyTier(
  attempts: number,
  errors: number,
  avgLatencyMs: number
): KeyHeatmapTier {
  if (attempts === 0) return 'nodata';
  const errorRate = errors / attempts;
  if (errorRate >= 0.14 || (errorRate >= 0.08 && avgLatencyMs >= 260)) {
    return 'error';
  }
  if (avgLatencyMs >= 210 || errorRate >= 0.05) {
    return 'slow';
  }
  return 'fast';
}

export function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
  }
  return Math.round(sorted[mid]);
}

export function computeStdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  const variance =
    values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return Math.round(Math.sqrt(variance));
}

export function computeWpm(correctChars: number, durationMs: number): number {
  if (durationMs <= 0 || correctChars <= 0) return 0;
  const minutes = durationMs / 60000;
  return Math.round(correctChars / 5 / minutes);
}

export function computeAccuracy(correctKeystrokes: number, totalKeystrokes: number): number {
  if (totalKeystrokes <= 0) return 100;
  return Math.round((correctKeystrokes / totalKeystrokes) * 1000) / 10;
}

export function aggregateRoundStats(records: KeystrokeRecord[]): {
  keyStats: Record<string, AggregateKeyStat>;
  bigramStats: Record<string, AggregateBigramStat>;
} {
  const keyStats: Record<string, AggregateKeyStat> = {};
  const bigramStats: Record<string, AggregateBigramStat> = {};

  for (const rec of records) {
    const key = normalizeKey(rec.expected);
    if (!keyStats[key]) {
      keyStats[key] = {
        key,
        attempts: 0,
        correct: 0,
        errors: 0,
        totalLatencyMs: 0,
        latencySamples: 0,
      };
    }

    const ks = keyStats[key];
    ks.attempts += 1;
    if (rec.correct) {
      ks.correct += 1;
    } else {
      ks.errors += 1;
    }

    // Only include clean, error-free first-attempt hits <= 3000ms in latency averages
    const validLatency = isCleanLatencyRecord(rec);

    if (validLatency) {
      ks.totalLatencyMs += rec.latencyMs;
      ks.latencySamples += 1;
    }

    if (rec.prevKey !== null) {
      const from = normalizeKey(rec.prevKey);
      const to = key;
      if (from !== ' ' && to !== ' ') {
        const bigram = `${from}->${to}`;
        if (!bigramStats[bigram]) {
          bigramStats[bigram] = {
            bigram,
            from,
            to,
            samples: 0,
            totalLatencyMs: 0,
            errors: 0,
          };
        }
        const bs = bigramStats[bigram];
        if (!rec.correct) {
          bs.errors += 1;
        } else if (validLatency) {
          bs.samples += 1;
          bs.totalLatencyMs += rec.latencyMs;
        }
      }
    }
  }

  return { keyStats, bigramStats };
}

export function buildKeyDiagnostics(
  keyStats: Record<string, AggregateKeyStat>,
  limit?: number
): KeyDiagnostic[] {
  const list: KeyDiagnostic[] = [];

  for (const stat of Object.values(keyStats)) {
    if (stat.key === ' ' || stat.attempts === 0) continue;
    // Exclude keys with zero clean latency samples when ranking Top N slowest keys
    if (limit !== undefined && stat.latencySamples === 0) continue;
    const avgLatencyMs =
      stat.latencySamples > 0
        ? Math.round(stat.totalLatencyMs / stat.latencySamples)
        : 0;
    const errorRate = stat.errors / stat.attempts;
    const finger = getFingerForKey(stat.key);
    list.push({
      key: stat.key,
      finger,
      fingerLabel: FINGER_META[finger].label,
      avgLatencyMs,
      errorRate: Math.round(errorRate * 1000) / 10,
      errors: stat.errors,
      attempts: stat.attempts,
      tier: classifyKeyTier(stat.attempts, stat.errors, avgLatencyMs),
    });
  }

  // Strictly sorted descending by the displayed Avg latency column
  list.sort((a, b) => {
    if (b.avgLatencyMs !== a.avgLatencyMs) {
      return b.avgLatencyMs - a.avgLatencyMs;
    }
    if (b.errors !== a.errors) {
      return b.errors - a.errors;
    }
    return a.key.localeCompare(b.key);
  });

  return limit !== undefined ? list.slice(0, limit) : list;
}

/**
 * Computes the user's median same-hand, different-finger roll latency (ms)
 * from the supplied bigram stats (falling back to overall median bigram latency or 160ms).
 */
export function computeMedianSameHandRollMs(
  bigramStats: Record<string, AggregateBigramStat>
): number {
  const sameHandRollAvgs: number[] = [];
  const allAvgs: number[] = [];

  for (const stat of Object.values(bigramStats)) {
    if (stat.samples <= 0) continue;
    const avgMs = Math.round(stat.totalLatencyMs / stat.samples);
    allAvgs.push(avgMs);

    const fromFinger = getFingerForKey(stat.from);
    const toFinger = getFingerForKey(stat.to);
    const fromHand = FINGER_META[fromFinger].hand;
    const toHand = FINGER_META[toFinger].hand;

    if (fromHand === toHand && fromFinger !== toFinger) {
      sameHandRollAvgs.push(avgMs);
    }
  }

  if (sameHandRollAvgs.length >= 2) {
    return computeMedian(sameHandRollAvgs);
  }
  if (allAvgs.length > 0) {
    return computeMedian(allAvgs);
  }
  return 160;
}

export function buildBigramDiagnostics(
  bigramStats: Record<string, AggregateBigramStat>,
  limit = 5,
  baselinePool?: Record<string, AggregateBigramStat>
): BigramDiagnostic[] {
  const medianSameHandRollMs = computeMedianSameHandRollMs(
    baselinePool ?? bigramStats
  );
  const list: BigramDiagnostic[] = [];

  for (const stat of Object.values(bigramStats)) {
    if (stat.samples === 0) continue;
    const avgLatencyMs = Math.round(stat.totalLatencyMs / stat.samples);
    const fromFinger = getFingerForKey(stat.from);
    const toFinger = getFingerForKey(stat.to);
    const classification = classifyBigramSignal(
      stat.from,
      stat.to,
      avgLatencyMs,
      medianSameHandRollMs
    );

    list.push({
      bigram: stat.bigram,
      from: stat.from,
      to: stat.to,
      fromFinger,
      toFinger,
      fingerPairLabel: `${FINGER_META[fromFinger].shortLabel} → ${FINGER_META[toFinger].shortLabel}`,
      avgLatencyMs,
      samples: stat.samples,
      errors: stat.errors,
      signal: classification.signal,
      signalLabel: classification.signalLabel,
      suspectedHop: classification.suspectedHop,
      hopReason: classification.reason,
    });
  }

  // Strictly sorted descending by the displayed Avg latency column
  list.sort((a, b) => {
    if (b.avgLatencyMs !== a.avgLatencyMs) {
      return b.avgLatencyMs - a.avgLatencyMs;
    }
    if (b.errors !== a.errors) {
      return b.errors - a.errors;
    }
    return a.bigram.localeCompare(b.bigram);
  });

  return list.slice(0, limit);
}

export function buildRoundSummary(params: {
  id: string;
  mode: DrillMode;
  wordCount: number;
  strictMode: boolean;
  promptLength: number;
  startedAt: number;
  finishedAt: number;
  records: KeystrokeRecord[];
}): RoundSummary {
  const {
    id,
    mode,
    wordCount,
    strictMode,
    promptLength,
    startedAt,
    finishedAt,
    records,
  } = params;

  const durationMs = Math.max(250, finishedAt - startedAt);
  const totalKeystrokes = records.length;
  const correctKeystrokes = records.filter((r) => r.correct).length;
  const errorCount = totalKeystrokes - correctKeystrokes;

  const validLatencies = records
    .filter(isCleanLatencyRecord)
    .map((r) => r.latencyMs);

  const { keyStats, bigramStats } = aggregateRoundStats(records);
  const slowestKeys = buildKeyDiagnostics(keyStats, 5);
  const slowestBigrams = buildBigramDiagnostics(bigramStats, 5);

  const rehabRecords = records.filter((r) => isRehabFocusKey(r.expected));
  const rehabTargetAccuracy =
    rehabRecords.length > 0
      ? computeAccuracy(
          rehabRecords.filter((r) => r.correct).length,
          rehabRecords.length
        )
      : null;

  return {
    id,
    timestamp: finishedAt,
    mode,
    wordCount,
    strictMode,
    durationMs,
    wpm: computeWpm(promptLength, durationMs),
    rawWpm: computeWpm(totalKeystrokes, durationMs),
    accuracy: computeAccuracy(correctKeystrokes, totalKeystrokes),
    totalKeystrokes,
    errorCount,
    medianLatencyMs: computeMedian(validLatencies),
    rhythmSdMs: computeStdDev(validLatencies),
    rehabTargetAccuracy,
    slowestKeys,
    slowestBigrams,
    roundKeyStats: keyStats,
    topBottleneckBigram: slowestBigrams[0]
      ? `${slowestBigrams[0].from} → ${slowestBigrams[0].to}`
      : null,
  };
}

export function mergeStats(
  existing: PersistentStats,
  records: KeystrokeRecord[],
  summary: RoundSummary
): PersistentStats {
  const { keyStats: roundKeys, bigramStats: roundBigrams } =
    aggregateRoundStats(records);

  const nextKeys: Record<string, AggregateKeyStat> = { ...existing.keyStats };
  for (const [k, stat] of Object.entries(roundKeys)) {
    const prev = nextKeys[k];
    if (!prev) {
      nextKeys[k] = { ...stat };
    } else {
      nextKeys[k] = {
        key: k,
        attempts: prev.attempts + stat.attempts,
        correct: prev.correct + stat.correct,
        errors: prev.errors + stat.errors,
        totalLatencyMs: prev.totalLatencyMs + stat.totalLatencyMs,
        latencySamples: prev.latencySamples + stat.latencySamples,
      };
    }
  }

  const nextBigrams: Record<string, AggregateBigramStat> = {
    ...existing.bigramStats,
  };
  for (const [b, stat] of Object.entries(roundBigrams)) {
    const prev = nextBigrams[b];
    if (!prev) {
      nextBigrams[b] = { ...stat };
    } else {
      nextBigrams[b] = {
        bigram: b,
        from: stat.from,
        to: stat.to,
        samples: prev.samples + stat.samples,
        totalLatencyMs: prev.totalLatencyMs + stat.totalLatencyMs,
        errors: prev.errors + stat.errors,
      };
    }
  }

  return {
    version: 1,
    keyStats: nextKeys,
    bigramStats: nextBigrams,
    history: [summary, ...existing.history].slice(0, 60),
  };
}

export function computeFingerProficiency(
  keyStats: Record<string, AggregateKeyStat>
): FingerProficiency[] {
  return ORDERED_FINGERS.map((finger) => {
    const meta = FINGER_META[finger];
    let attempts = 0;
    let correct = 0;
    let errors = 0;
    let totalLatencyMs = 0;
    let latencySamples = 0;

    for (const stat of Object.values(keyStats)) {
      if (getFingerForKey(stat.key) !== finger) continue;
      attempts += stat.attempts;
      correct += stat.correct;
      errors += stat.errors;
      totalLatencyMs += stat.totalLatencyMs;
      latencySamples += stat.latencySamples;
    }

    const avgLatencyMs =
      latencySamples > 0 ? Math.round(totalLatencyMs / latencySamples) : 0;

    return {
      finger,
      label: meta.label,
      shortLabel: meta.shortLabel,
      hand: meta.hand,
      isRehabFocus: meta.isRehabFocus,
      attempts,
      errors,
      accuracy: attempts > 0 ? computeAccuracy(correct, attempts) : 0,
      avgLatencyMs,
      tier: classifyKeyTier(attempts, errors, avgLatencyMs),
    };
  });
}

/**
 * Rolls up Polish diacritic stats (ą→a, ć→c, ę→e, ł→l, ń→n, ó→o, ś→s, ź→x, ż→z)
 * onto their corresponding base QWERTY keys so the keyboard heatmap stays clean
 * while tables can still track individual diacritics.
 */
export function rollUpKeyStatsForKeyboard(
  keyStats: Record<string, AggregateKeyStat>
): Record<string, AggregateKeyStat> {
  const rolled: Record<string, AggregateKeyStat> = {};

  for (const stat of Object.values(keyStats)) {
    const baseKey = getBaseKeyForChar(stat.key);
    const prev = rolled[baseKey];
    if (!prev) {
      rolled[baseKey] = {
        key: baseKey,
        attempts: stat.attempts,
        correct: stat.correct,
        errors: stat.errors,
        totalLatencyMs: stat.totalLatencyMs,
        latencySamples: stat.latencySamples,
      };
    } else {
      rolled[baseKey] = {
        key: baseKey,
        attempts: prev.attempts + stat.attempts,
        correct: prev.correct + stat.correct,
        errors: prev.errors + stat.errors,
        totalLatencyMs: prev.totalLatencyMs + stat.totalLatencyMs,
        latencySamples: prev.latencySamples + stat.latencySamples,
      };
    }
  }

  return rolled;
}

export function getBigramsForKey(
  bigramStats: Record<string, AggregateBigramStat>,
  targetKey: string,
  limit = 4
): BigramDiagnostic[] {
  const norm = normalizeKey(targetKey);
  const relatedDiacritic = BASE_KEY_TO_POLISH_DIACRITIC[norm] ?? null;
  const filtered: Record<string, AggregateBigramStat> = {};
  for (const [k, stat] of Object.entries(bigramStats)) {
    const matchesFrom = stat.from === norm || (relatedDiacritic !== null && stat.from === relatedDiacritic);
    const matchesTo = stat.to === norm || (relatedDiacritic !== null && stat.to === relatedDiacritic);
    if (matchesFrom || matchesTo) {
      filtered[k] = stat;
    }
  }
  return buildBigramDiagnostics(filtered, limit, bigramStats);
}
