import { useMemo } from 'react';
import { ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { getDisplayKeyLabel, getFingerForKey } from '../data/keyboardMap';
import { formatActiveDuration } from '../data/rehabSchedule';
import {
  ACCURACY_TARGET_PCT,
  buildBaselineComparison,
} from '../engine/dailySession';
import {
  KEY_TIER_LABELS,
  SIGNAL_LABELS,
  UI_TEXT,
  getFingerLabel,
  getFingerPairLabel,
} from '../i18n/translations';
import type {
  AppLanguage,
  BigramDiagnostic,
  BigramSignalType,
  DailySessionSummary,
  DayBaselineSnapshot,
  KeyHeatmapTier,
  PersistentStats,
} from '../types/typing';

interface DailySessionSummaryViewProps {
  summary: DailySessionSummary;
  day1Baseline: DayBaselineSnapshot | null;
  persistentStats: PersistentStats;
  language: AppLanguage;
  onStartDay: (day: number) => void;
  onBackToFreePractice: () => void;
}

const TIER_COLORS: Record<KeyHeatmapTier, string> = {
  fast: 'text-[#7BC98F]',
  slow: 'text-[#E8B84B]',
  error: 'text-[#F87171]',
  nodata: 'text-[#788296]',
};

const SIGNAL_STYLES: Record<BigramSignalType, string> = {
  'suspected-finger-hop': 'font-medium text-[#E8B84B]',
  'same-finger-sfb': 'font-medium text-[#B1BDFA]',
  'cross-hand-hesitation': 'font-medium text-[#9AA3B5]',
  smooth: 'text-[#7BC98F]',
};

function resolveBigramSignal(
  b: BigramDiagnostic,
  lang: AppLanguage
): { label: string; className: string } {
  const signal: BigramSignalType = b.signal ?? (b.suspectedHop ? 'suspected-finger-hop' : 'smooth');
  return {
    label: SIGNAL_LABELS[lang][signal] ?? SIGNAL_LABELS[lang].smooth,
    className: SIGNAL_STYLES[signal] ?? SIGNAL_STYLES.smooth,
  };
}

function formatDelta(
  deltaMs: number | null,
  lang: AppLanguage
): { text: string; className: string } {
  const t = UI_TEXT[lang];
  if (deltaMs === null) return { text: '—', className: 'text-[#788296]' };
  if (deltaMs <= -10) return { text: `${deltaMs}${t.fasterSuffix}`, className: 'text-[#7BC98F]' };
  if (deltaMs >= 10) return { text: `+${deltaMs}${t.slowerSuffix}`, className: 'text-[#F87171]' };
  return { text: `${deltaMs >= 0 ? '+' : ''}${deltaMs}ms`, className: 'text-[#CBD3E1]' };
}

export function DailySessionSummaryView({
  summary,
  day1Baseline,
  language,
  onStartDay,
  onBackToFreePractice,
}: DailySessionSummaryViewProps) {
  const t = UI_TEXT[language];
  const isComparisonDay = summary.day === 7 || summary.day === 14;
  const nextDay = summary.day < 14 ? summary.day + 1 : 14;

  const comparison = useMemo(() => {
    if (!isComparisonDay || !day1Baseline) return null;
    return buildBaselineComparison(
      day1Baseline,
      summary.sessionKeyStats,
      summary.sessionBigramStats
    );
  }, [
    isComparisonDay,
    day1Baseline,
    summary.sessionKeyStats,
    summary.sessionBigramStats,
  ]);

  return (
    <section
      aria-label={t.dailySummaryTitle}
      data-testid="daily-session-summary"
      className="w-full space-y-8"
    >
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#222630] pb-5">
        <div className="space-y-1">
          <p className="font-mono text-xs text-[#7BC98F]">
            {t.dayCompletedLine(summary.day, summary.completedBlocks, summary.totalBlocks)}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-[#E6EAF2]">
            {t.dailySummaryTitle}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackToFreePractice}
            className="cursor-pointer whitespace-nowrap shrink-0 rounded-md border border-[#2B313E] bg-[#181B22] px-3.5 py-2 text-xs font-medium text-[#CBD3E1] transition-colors hover:border-[#3A4252] hover:text-[#E6EAF2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B714]"
          >
            {t.standalonePractice}
          </button>

          <button
            type="button"
            onClick={() => onStartDay(nextDay)}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-[#E2B714] px-4 py-2 text-xs font-semibold text-[#111317] transition-colors hover:bg-[#ECC637] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B714]"
          >
            <span>
              {summary.day < 14 ? t.startNextDay(nextDay) : t.replayDay14}
            </span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Primary KPI row */}
      <div className="grid grid-cols-2 gap-6 border-b border-[#222630] pb-6 sm:grid-cols-4">
        <div>
          <p className="text-xs text-[#8D96A8]">{t.activeTypingTime}</p>
          <p
            data-testid="summary-active-time"
            className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#E6EAF2]"
          >
            {formatActiveDuration(summary.activeTypingMs)}
          </p>
          <p className="mt-1 text-xs text-[#788296]">{t.excludesIdle}</p>
        </div>

        <div>
          <p className="text-xs text-[#8D96A8]">{t.overallAccuracy}</p>
          <p
            data-testid="summary-accuracy"
            className={`mt-1 font-mono text-3xl font-semibold tabular-nums ${
              summary.targetMet ? 'text-[#7BC98F]' : 'text-[#E8B84B]'
            }`}
          >
            {summary.totalKeystrokes > 0 ? `${summary.accuracy.toFixed(1)}%` : '—'}
          </p>
          <p
            data-testid="summary-target-status"
            className={`mt-1 inline-flex items-center gap-1 text-xs font-medium ${
              summary.targetMet ? 'text-[#7BC98F]' : 'text-[#E8B84B]'
            }`}
          >
            {summary.targetMet ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.targetMet(ACCURACY_TARGET_PCT)}</span>
              </>
            ) : (
              <>
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.belowTarget(ACCURACY_TARGET_PCT)}</span>
              </>
            )}
          </p>
        </div>

        <div>
          <p className="text-xs text-[#8D96A8]">{t.medianLatency}</p>
          <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#E6EAF2]">
            {summary.medianLatencyMs > 0 ? `${summary.medianLatencyMs}` : '—'}
            {summary.medianLatencyMs > 0 && (
              <span className="ml-0.5 text-base font-normal text-[#8D96A8]">ms</span>
            )}
          </p>
          <p className="mt-1 font-mono text-xs tabular-nums text-[#788296]">
            {t.errorsOutOfKeys(summary.errorCount, summary.totalKeystrokes)}
          </p>
        </div>

        <div>
          <p className="text-xs text-[#8D96A8]">{t.sessionSpeed}</p>
          <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#E6EAF2]">
            {summary.wpm}
            <span className="ml-1 text-base font-normal text-[#8D96A8]">WPM</span>
          </p>
          <p className="mt-1 text-xs text-[#788296]">{t.strictEnforced}</p>
        </div>
      </div>

      {/* Day 1 Baseline Snapshot Notice */}
      {summary.day === 1 && (
        <div
          data-testid="day1-baseline-notice"
          className="rounded-lg border border-[#2B3848] bg-[#141A24] px-5 py-4 text-sm text-[#CBD3E1]"
        >
          <p className="font-medium text-[#E6EAF2]">{t.day1SnapshotTitle}</p>
          <p className="mt-1 text-xs text-[#8D96A8]">{t.day1SnapshotDesc}</p>
        </div>
      )}

      {/* Day 7 & Day 14 Side-by-Side Comparison against Day 1 Baseline */}
      {isComparisonDay && (
        <div
          data-testid="baseline-comparison"
          className="space-y-4 border-b border-[#222630] pb-8"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#E6EAF2]">
                {t.comparisonTitle(summary.day)}
              </h2>
              <p className="text-xs text-[#8D96A8]">{t.comparisonSub}</p>
            </div>
            {day1Baseline && (
              <p className="font-mono text-xs tabular-nums text-[#8D96A8]">
                {t.day1SummaryMeta(
                  day1Baseline.accuracy.toFixed(1),
                  day1Baseline.medianLatencyMs
                )}
              </p>
            )}
          </div>

          {!comparison ? (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#222731] bg-[#15181F] p-5 text-sm text-[#8D96A8]">
              <span>{t.noBaselineNotice}</span>
              <button
                type="button"
                onClick={() => onStartDay(1)}
                className="cursor-pointer whitespace-nowrap shrink-0 rounded-md border border-[#2B313E] bg-[#1B1F28] px-3 py-1.5 text-xs font-medium text-[#E6EAF2] hover:border-[#3A4252]"
              >
                {t.runDay1Baseline}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Baseline Bigrams Comparison */}
              <div className="overflow-x-auto rounded-lg border border-[#222731] bg-[#15181F]">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#222731] text-xs text-[#7D8699]">
                      <th className="px-4 py-2.5 font-medium">{t.colDay1Bigram}</th>
                      <th className="px-4 py-2.5 text-right font-medium">{t.dayLabel(1)}</th>
                      <th className="px-4 py-2.5 text-right font-medium">
                        {t.dayLabel(summary.day)}
                      </th>
                      <th className="px-4 py-2.5 text-right font-medium">{t.colDelta}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E222C]">
                    {comparison.bigrams.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-3 text-xs text-[#788296]">
                          {t.noDay1Bigrams}
                        </td>
                      </tr>
                    ) : (
                      comparison.bigrams.map((row) => {
                        const d = formatDelta(row.deltaMs, language);
                        return (
                          <tr key={row.bigram}>
                            <td className="px-4 py-2.5 font-mono font-semibold text-[#E6EAF2]">
                              {getDisplayKeyLabel(row.from, language)}{' '}
                              <span className="text-[#5E677A]">→</span>{' '}
                              {getDisplayKeyLabel(row.to, language)}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#8D96A8]">
                              {row.baselineAvgMs}ms
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#E6EAF2]">
                              {row.currentAvgMs !== null ? `${row.currentAvgMs}ms` : '—'}
                            </td>
                            <td className={`px-4 py-2.5 text-right font-mono text-xs font-medium tabular-nums ${d.className}`}>
                              {d.text}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Baseline Keys Comparison */}
              <div className="overflow-x-auto rounded-lg border border-[#222731] bg-[#15181F]">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#222731] text-xs text-[#7D8699]">
                      <th className="px-4 py-2.5 font-medium">{t.colDay1Key}</th>
                      <th className="px-4 py-2.5 text-right font-medium">{t.dayLabel(1)}</th>
                      <th className="px-4 py-2.5 text-right font-medium">
                        {t.dayLabel(summary.day)}
                      </th>
                      <th className="px-4 py-2.5 text-right font-medium">{t.colDelta}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E222C]">
                    {comparison.keys.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-3 text-xs text-[#788296]">
                          {t.noDay1Keys}
                        </td>
                      </tr>
                    ) : (
                      comparison.keys.map((row) => {
                        const d = formatDelta(row.deltaMs, language);
                        return (
                          <tr key={row.key}>
                            <td className="px-4 py-2.5">
                              <span className="font-mono font-semibold text-[#E6EAF2]">
                                {getDisplayKeyLabel(row.key, language)}
                              </span>
                              <span className="ml-2 text-xs text-[#7D8699]">
                                {getFingerLabel(getFingerForKey(row.key), language)}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#8D96A8]">
                              {row.baselineAvgMs}ms
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#E6EAF2]">
                              {row.currentAvgMs !== null ? `${row.currentAvgMs}ms` : '—'}
                            </td>
                            <td className={`px-4 py-2.5 text-right font-mono text-xs font-medium tabular-nums ${d.className}`}>
                              {d.text}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Session Top 5 Slowest Bigrams & Top 5 Slowest Keys */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-[#E6EAF2]">
            {t.top5BigramsSession}
          </h2>
          {summary.slowestBigrams.length === 0 ? (
            <p className="rounded-lg border border-[#222731] bg-[#15181F] p-4 text-sm text-[#8D96A8]">
              {t.notEnoughBigrams}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[#222731] bg-[#15181F]">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#222731] text-xs text-[#7D8699]">
                    <th className="px-4 py-2.5 font-medium">{t.colTransition}</th>
                    <th className="px-4 py-2.5 font-medium">{t.colFingerRoll}</th>
                    <th className="px-4 py-2.5 text-right font-medium">{t.colAvg}</th>
                    <th className="px-4 py-2.5 text-right font-medium">{t.colSignal}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E222C]">
                  {summary.slowestBigrams.map((b) => {
                    const sig = resolveBigramSignal(b, language);
                    return (
                      <tr key={b.bigram} className="hover:bg-[#1A1E27]">
                        <td className="px-4 py-2.5 font-mono font-semibold text-[#E6EAF2]">
                          {getDisplayKeyLabel(b.from, language)}{' '}
                          <span className="text-[#5E677A]">→</span>{' '}
                          {getDisplayKeyLabel(b.to, language)}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-[#9AA3B5]">
                          {getFingerPairLabel(b.fromFinger, b.toFinger, language)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#E6EAF2]">
                          {b.avgLatencyMs > 0 ? `${b.avgLatencyMs}ms` : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-right text-xs whitespace-nowrap">
                          <span className={sig.className}>{sig.label}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <h2 className="text-base font-semibold text-[#E6EAF2]">
            {t.top5KeysSession}
          </h2>
          {summary.slowestKeys.length === 0 ? (
            <p className="rounded-lg border border-[#222731] bg-[#15181F] p-4 text-sm text-[#8D96A8]">
              {t.notEnoughKeys}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[#222731] bg-[#15181F]">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#222731] text-xs text-[#7D8699]">
                    <th className="px-4 py-2.5 font-medium">{t.colKey}</th>
                    <th className="px-4 py-2.5 font-medium">{t.colFinger}</th>
                    <th className="px-4 py-2.5 text-right font-medium">{t.colAvg}</th>
                    <th className="px-4 py-2.5 text-right font-medium">{t.colErrors}</th>
                    <th className="px-4 py-2.5 text-right font-medium">{t.colStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E222C]">
                  {summary.slowestKeys.map((k) => {
                    const tierText = KEY_TIER_LABELS[language][k.tier]?.short ?? '—';
                    const tierClass = TIER_COLORS[k.tier] ?? TIER_COLORS.nodata;
                    return (
                      <tr key={k.key} className="hover:bg-[#1A1E27]">
                        <td className="px-4 py-2.5 font-mono font-semibold text-[#E6EAF2]">
                          {getDisplayKeyLabel(k.key, language)}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-[#9AA3B5]">
                          {getFingerLabel(k.finger, language)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#E6EAF2]">
                          {k.avgLatencyMs > 0 ? `${k.avgLatencyMs}ms` : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#CBD3E1]">
                          {k.errors}
                        </td>
                        <td className={`px-4 py-2.5 text-right text-xs font-medium ${tierClass}`}>
                          {tierText}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
