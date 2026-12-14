import { useState } from 'react';
import { ArrowRight, RotateCcw, Target } from 'lucide-react';
import { getDisplayKeyLabel } from '../data/keyboardMap';
import {
  KEY_TIER_LABELS,
  MODE_COPY,
  SIGNAL_LABELS,
  UI_TEXT,
  getFingerLabel,
  getFingerPairLabel,
} from '../i18n/translations';
import type {
  AppLanguage,
  BigramDiagnostic,
  BigramSignalType,
  KeyHeatmapTier,
  PersistentStats,
  RoundSummary,
} from '../types/typing';
import { VirtualKeyboard } from './VirtualKeyboard';

interface RoundResultsProps {
  summary: RoundSummary;
  persistentStats: PersistentStats;
  language: AppLanguage;
  onNextDrill: () => void;
  onRepeatDrill: () => void;
  onSwitchToAdaptive: () => void;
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

export function RoundResults({
  summary,
  persistentStats,
  language,
  onNextDrill,
  onRepeatDrill,
  onSwitchToAdaptive,
}: RoundResultsProps) {
  const t = UI_TEXT[language];
  const [heatmapScope, setHeatmapScope] = useState<'round' | 'all-time'>('round');
  const modeLabel = MODE_COPY[language][summary.mode]?.label ?? summary.mode;

  const suspectedHopCount = summary.slowestBigrams.filter((b) => b.suspectedHop).length;
  const firstHop = summary.slowestBigrams.find((b) => b.suspectedHop);

  return (
    <section
      aria-label={t.roundDiagnostics}
      data-testid="round-results"
      className="w-full space-y-8"
    >
      {/* Top headline + keyboard-first actions */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#222630] pb-5">
        <div className="space-y-1">
          <p className="text-xs text-[#8D96A8]">
            {modeLabel} · {summary.wordCount} {t.tokensLabel} ·{' '}
            {summary.strictMode ? t.strictModeTag : t.freeModeTag}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-[#E6EAF2]">
            {t.roundDiagnostics}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRepeatDrill}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-[#2B313E] bg-[#181B22] px-3.5 py-2 text-xs font-medium text-[#CBD3E1] transition-colors hover:border-[#3A4252] hover:text-[#E6EAF2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B714]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.repeatSame}</span>
          </button>

          {summary.mode !== 'adaptive-weakness' && (
            <button
              type="button"
              onClick={onSwitchToAdaptive}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-[#2B313E] bg-[#181B22] px-3.5 py-2 text-xs font-medium text-[#CBD3E1] transition-colors hover:border-[#3A4252] hover:text-[#E6EAF2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B714]"
            >
              <Target className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.drillWeakest}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onNextDrill}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-[#E2B714] px-4 py-2 text-xs font-semibold text-[#111317] transition-colors hover:bg-[#ECC637] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B714]"
          >
            <span>{t.nextDrill}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Accuracy-first primary metric strip */}
      <div className="grid grid-cols-2 gap-6 border-b border-[#222630] pb-6 sm:grid-cols-4">
        <div>
          <p className="text-xs text-[#8D96A8]">{t.accuracy}</p>
          <p
            data-testid="result-accuracy"
            className={`mt-1 font-mono text-3xl font-semibold tabular-nums ${
              summary.accuracy >= 96
                ? 'text-[#7BC98F]'
                : summary.accuracy >= 90
                ? 'text-[#E2B714]'
                : 'text-[#F87171]'
            }`}
          >
            {summary.accuracy.toFixed(1)}%
          </p>
          <p className="mt-1 font-mono text-xs tabular-nums text-[#788296]">
            {summary.errorCount} {t.mistakesWord(summary.errorCount)} / {summary.totalKeystrokes} {t.keysWord}
          </p>
        </div>

        <div>
          <p className="text-xs text-[#8D96A8]">{t.medianLatency}</p>
          <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#E6EAF2]">
            {summary.medianLatencyMs}
            <span className="ml-0.5 text-base font-normal text-[#8D96A8]">ms</span>
          </p>
          <p className="mt-1 font-mono text-xs tabular-nums text-[#788296]">
            {t.rhythmSpread(summary.rhythmSdMs)}
          </p>
        </div>

        <div>
          <p className="text-xs text-[#8D96A8]">{t.netSpeed}</p>
          <p
            data-testid="result-wpm"
            className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#E6EAF2]"
          >
            {summary.wpm}
            <span className="ml-1 text-base font-normal text-[#8D96A8]">WPM</span>
          </p>
          <p className="mt-1 font-mono text-xs tabular-nums text-[#788296]">
            {t.rawSpeed(summary.rawWpm, (summary.durationMs / 1000).toFixed(1))}
          </p>
        </div>

        <div>
          <p className="text-xs text-[#8D96A8]">{t.rehabFingerAcc}</p>
          <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#E6EAF2]">
            {summary.rehabTargetAccuracy !== null
              ? `${summary.rehabTargetAccuracy.toFixed(1)}%`
              : '—'}
          </p>
          <p className="mt-1 text-xs text-[#788296]">{t.rehabFingerSub}</p>
        </div>
      </div>

      {/* Bottlenecks (2 clean side-by-side tables) */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Top 5 Slowest Bigrams */}
        <div className="space-y-3" data-testid="slowest-bigrams">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold text-[#E6EAF2]">{t.top5Bigrams}</h2>
            <span className="text-xs text-[#8D96A8]">
              {t.suspectedHopsBadge(suspectedHopCount)}
            </span>
          </div>

          {summary.slowestBigrams.length === 0 ? (
            <p className="rounded-lg border border-[#222731] bg-[#15181F] p-4 text-sm text-[#8D96A8]">
              {t.noBigramsMsg}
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

          {firstHop && (
            <p className="text-xs leading-relaxed text-[#8D96A8]">
              {t.hopTip(firstHop.from, firstHop.to)}
            </p>
          )}
        </div>

        {/* Top 5 Slowest Keys */}
        <div className="space-y-3" data-testid="slowest-keys">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold text-[#E6EAF2]">{t.top5Keys}</h2>
            <span className="text-xs text-[#8D96A8]">{t.sortedByAvg}</span>
          </div>

          {summary.slowestKeys.length === 0 ? (
            <p className="rounded-lg border border-[#222731] bg-[#15181F] p-4 text-sm text-[#8D96A8]">
              {t.noKeysMsg}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[#222731] bg-[#15181F]">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#222731] text-xs text-[#7D8699]">
                    <th className="px-4 py-2.5 font-medium">{t.colKey}</th>
                    <th className="px-4 py-2.5 font-medium">{t.colAssignedFinger}</th>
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

      {/* Round / Cumulative Keyboard Heatmap preview */}
      <div className="space-y-3 border-t border-[#222630] pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#E6EAF2]">{t.keyboardHeatmap}</h2>
          <div
            role="group"
            aria-label={t.keyboardHeatmap}
            className="flex items-center gap-1 rounded-lg bg-[#171A21] p-1"
          >
            <button
              type="button"
              aria-pressed={heatmapScope === 'round'}
              onClick={() => setHeatmapScope('round')}
              className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                heatmapScope === 'round'
                  ? 'bg-[#252A36] text-[#E6EAF2]'
                  : 'text-[#8D96A8] hover:text-[#CBD3E1]'
              }`}
            >
              {t.thisRound}
            </button>
            <button
              type="button"
              aria-pressed={heatmapScope === 'all-time'}
              onClick={() => setHeatmapScope('all-time')}
              className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                heatmapScope === 'all-time'
                  ? 'bg-[#252A36] text-[#E6EAF2]'
                  : 'text-[#8D96A8] hover:text-[#CBD3E1]'
              }`}
            >
              {t.allTime}
            </button>
          </div>
        </div>

        <VirtualKeyboard
          mode="heatmap"
          language={language}
          compact
          keyStats={
            heatmapScope === 'round'
              ? summary.roundKeyStats
              : persistentStats.keyStats
          }
        />
      </div>
    </section>
  );
}
