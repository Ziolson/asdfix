import { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  BASE_KEY_TO_POLISH_DIACRITIC,
  FINGER_META,
  getDisplayKeyLabel,
  getFingerForKey,
} from '../data/keyboardMap';
import {
  classifyKeyTier,
  computeAccuracy,
  computeFingerProficiency,
  getBigramsForKey,
  rollUpKeyStatsForKeyboard,
} from '../engine/metricsEngine';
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
  KeyHeatmapTier,
  PersistentStats,
} from '../types/typing';
import { VirtualKeyboard } from './VirtualKeyboard';

interface HeatmapViewProps {
  stats: PersistentStats;
  language: AppLanguage;
  onResetStats: () => void;
  onStartPractice: () => void;
}

const TIER_COLORS: Record<KeyHeatmapTier, string> = {
  fast: 'text-[#7BC98F]',
  slow: 'text-[#E8B84B]',
  error: 'text-[#F87171]',
  nodata: 'text-[#788296]',
};

const SIGNAL_STYLES: Record<BigramSignalType, string> = {
  'suspected-finger-hop': 'text-[#E8B84B]',
  'same-finger-sfb': 'text-[#B1BDFA]',
  'cross-hand-hesitation': 'text-[#9AA3B5]',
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

export function HeatmapView({
  stats,
  language,
  onResetStats,
  onStartPractice,
}: HeatmapViewProps) {
  const t = UI_TEXT[language];
  const [selectedKey, setSelectedKey] = useState<string>('l');
  const [confirmingReset, setConfirmingReset] = useState(false);

  const hasData = Object.keys(stats.keyStats).length > 0;
  const rolledKeyStats = useMemo(
    () => rollUpKeyStatsForKeyboard(stats.keyStats),
    [stats.keyStats]
  );
  const fingerProficiency = useMemo(
    () => computeFingerProficiency(stats.keyStats),
    [stats.keyStats]
  );

  // Inspect rolled-up stats for the selected QWERTY base key, plus optional Polish diacritic sub-detail
  const selectedStat = rolledKeyStats[selectedKey];
  const relatedDiacriticChar = BASE_KEY_TO_POLISH_DIACRITIC[selectedKey] ?? null;
  const diacriticStat = relatedDiacriticChar ? stats.keyStats[relatedDiacriticChar] : undefined;
  const diacriticAvgMs =
    diacriticStat && diacriticStat.latencySamples > 0
      ? Math.round(diacriticStat.totalLatencyMs / diacriticStat.latencySamples)
      : 0;

  const selectedFingerId = getFingerForKey(selectedKey);
  const selectedFinger = FINGER_META[selectedFingerId];
  const selectedAvgMs =
    selectedStat && selectedStat.latencySamples > 0
      ? Math.round(selectedStat.totalLatencyMs / selectedStat.latencySamples)
      : 0;
  const selectedAcc = selectedStat
    ? computeAccuracy(selectedStat.correct, selectedStat.attempts)
    : 0;
  const selectedTier: KeyHeatmapTier = selectedStat
    ? classifyKeyTier(selectedStat.attempts, selectedStat.errors, selectedAvgMs)
    : 'nodata';
  const relatedBigrams = useMemo(
    () => getBigramsForKey(stats.bigramStats, selectedKey, 4),
    [stats.bigramStats, selectedKey]
  );

  const totalAttempts = useMemo(
    () =>
      Object.values(stats.keyStats).reduce((sum, s) => sum + s.attempts, 0),
    [stats.keyStats]
  );

  return (
    <section aria-label={t.cumulativeHeatmapTitle} className="w-full space-y-8">
      {/* Header row with safe two-step Reset Stats */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#222630] pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-[#E6EAF2]">
            {t.cumulativeHeatmapTitle}
          </h1>
          <p className="text-sm text-[#8D96A8]">
            {hasData
              ? t.heatmapStatsLine(stats.history.length, totalAttempts.toLocaleString())
              : t.heatmapEmptyLine}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!confirmingReset ? (
            <button
              type="button"
              disabled={!hasData}
              onClick={() => setConfirmingReset(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-[#2B313E] bg-[#181B22] px-3.5 py-2 text-xs font-medium text-[#CBD3E1] transition-colors hover:border-[#F87171]/60 hover:text-[#FCA5A5] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B714]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.resetStats}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#FCA5A5]">{t.clearLocalConfirm}</span>
              <button
                type="button"
                onClick={() => {
                  onResetStats();
                  setConfirmingReset(false);
                }}
                className="cursor-pointer whitespace-nowrap shrink-0 rounded-md bg-[#DC2626] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#EF4444] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F87171]"
              >
                {t.confirmReset}
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="cursor-pointer whitespace-nowrap shrink-0 rounded-md border border-[#2B313E] bg-[#181B22] px-3 py-1.5 text-xs font-medium text-[#CBD3E1] hover:text-white"
              >
                {t.cancel}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Heatmap Keyboard */}
      <VirtualKeyboard
        mode="heatmap"
        language={language}
        keyStats={stats.keyStats}
        selectedKey={selectedKey}
        onSelectKey={setSelectedKey}
      />

      {/* Selected Key Inspector */}
      <div
        data-testid="key-inspector"
        className="rounded-xl border border-[#222731] bg-[#15181F] p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#222731] pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#2F3644] bg-[#1C2029] font-mono text-lg font-semibold text-[#E6EAF2]">
              {getDisplayKeyLabel(selectedKey, language)}
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[#E6EAF2]">
                {t.keyInspectorHeading(getDisplayKeyLabel(selectedKey, language))} —{' '}
                <span style={{ color: selectedFinger.textTint }}>
                  {getFingerLabel(selectedFingerId, language)}
                </span>
              </h2>
              <p className="text-xs text-[#8D96A8]">
                {t.homeAnchorLabel}:{' '}
                <span className="font-mono text-[#CBD3E1]">
                  {getDisplayKeyLabel(selectedFinger.homeKey, language)}
                </span>{' '}
                ·{' '}
                <span className={TIER_COLORS[selectedTier]}>
                  {KEY_TIER_LABELS[language][selectedTier].long}
                </span>
              </p>
              {relatedDiacriticChar && diacriticStat && diacriticStat.attempts > 0 && (
                <p className="mt-1 font-mono text-[11px] text-[#E2B714]">
                  {t.includesDiacritic(
                    relatedDiacriticChar,
                    diacriticStat.attempts,
                    diacriticAvgMs,
                    diacriticStat.errors
                  )}
                </p>
              )}
            </div>
          </div>

          {selectedStat ? (
            <div className="flex flex-wrap items-center gap-6 font-mono text-sm tabular-nums">
              <div>
                <span className="block text-[11px] font-sans text-[#7D8699]">
                  {t.avgLatency}
                </span>
                <span className="font-semibold text-[#E6EAF2]">
                  {selectedAvgMs > 0 ? `${selectedAvgMs}ms` : '—'}
                </span>
              </div>
              <div>
                <span className="block text-[11px] font-sans text-[#7D8699]">
                  {t.accuracy}
                </span>
                <span className="font-semibold text-[#E6EAF2]">
                  {selectedAcc.toFixed(1)}%
                </span>
              </div>
              <div>
                <span className="block text-[11px] font-sans text-[#7D8699]">
                  {t.samples}
                </span>
                <span className="font-semibold text-[#CBD3E1]">
                  {selectedStat.attempts} ({selectedStat.errors} {t.errShort})
                </span>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={onStartPractice}
              className="cursor-pointer whitespace-nowrap shrink-0 rounded-md bg-[#E2B714] px-3.5 py-2 text-xs font-semibold text-[#111317] hover:bg-[#ECC637]"
            >
              {t.practiceToCollect}
            </button>
          )}
        </div>

        <div className="mt-4">
          <p className="text-xs font-medium text-[#8D96A8]">
            {t.slowestTransitionsFor(getDisplayKeyLabel(selectedKey, language))}
          </p>
          {relatedBigrams.length === 0 ? (
            <p className="mt-2 text-xs text-[#6B7487]">{t.noTransitionsForKey}</p>
          ) : (
            <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {relatedBigrams.map((b) => {
                const sig = resolveBigramSignal(b, language);
                return (
                  <div
                    key={b.bigram}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#222731] bg-[#111317] px-3 py-2.5"
                  >
                    <div>
                      <p className="font-mono text-sm font-semibold text-[#E6EAF2]">
                        {getDisplayKeyLabel(b.from, language)} →{' '}
                        {getDisplayKeyLabel(b.to, language)}
                      </p>
                      <p className="text-[11px] text-[#7D8699]">
                        {getFingerPairLabel(b.fromFinger, b.toFinger, language)}
                      </p>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <p className="text-sm font-semibold text-[#E6EAF2]">
                        {b.avgLatencyMs > 0 ? `${b.avgLatencyMs}ms` : '—'}
                      </p>
                      <p className={`text-[11px] font-sans ${sig.className}`}>
                        {sig.label}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 8-Finger Proficiency Breakdown */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-[#E6EAF2]">
            {t.fingerBalanceTitle}
          </h2>
          <span className="text-xs text-[#8D96A8]">{t.rehabFocusLegend}</span>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#222731] bg-[#15181F]">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#222731] text-xs text-[#7D8699]">
                <th className="px-4 py-2.5 font-medium">{t.colFinger}</th>
                <th className="px-4 py-2.5 font-medium">{t.colRole}</th>
                <th className="px-4 py-2.5 text-right font-medium">{t.colSamples}</th>
                <th className="px-4 py-2.5 text-right font-medium">{t.accuracy}</th>
                <th className="px-4 py-2.5 text-right font-medium">{t.colAvgLatency}</th>
                <th className="px-4 py-2.5 text-right font-medium">{t.colStatus}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E222C]">
              {fingerProficiency.map((fp) => {
                const meta = FINGER_META[fp.finger];
                const tierColor = TIER_COLORS[fp.tier];
                const tierLabel = KEY_TIER_LABELS[language][fp.tier].long;
                return (
                  <tr key={fp.finger} className="hover:bg-[#1A1E27]">
                    <td className="px-4 py-2.5 font-medium text-[#E6EAF2]">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-xs"
                          style={{ backgroundColor: meta.accentHex }}
                          aria-hidden="true"
                        />
                        <span>{getFingerLabel(fp.finger, language)}</span>
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[#8D96A8]">
                      {fp.isRehabFocus ? t.roleRehab : t.roleAnchor}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#CBD3E1]">
                      {fp.attempts}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#E6EAF2]">
                      {fp.attempts > 0 ? `${fp.accuracy.toFixed(1)}%` : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#E6EAF2]">
                      {fp.avgLatencyMs > 0 ? `${fp.avgLatencyMs}ms` : '—'}
                    </td>
                    <td className={`px-4 py-2.5 text-right text-xs font-medium ${tierColor}`}>
                      {tierLabel}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
