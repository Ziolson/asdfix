import { useMemo } from 'react';
import {
  FINGER_META,
  KEYBOARD_ROWS,
  ORDERED_FINGERS,
  getBaseKeyForChar,
  getDisplayKeyLabel,
  getFingerForKey,
  getPolishDiacriticInfo,
  normalizeKey,
} from '../data/keyboardMap';
import { classifyKeyTier, rollUpKeyStatsForKeyboard } from '../engine/metricsEngine';
import {
  FINGER_SHORT_LABELS,
  KEY_TIER_LABELS,
  UI_TEXT,
  getFingerLabel,
  getRightThumbLabel,
} from '../i18n/translations';
import type { AggregateKeyStat, AppLanguage, KeyHeatmapTier } from '../types/typing';

interface VirtualKeyboardProps {
  mode: 'guide' | 'heatmap';
  language?: AppLanguage;
  nextKey?: string | null;
  wrongKey?: string | null;
  keyStats?: Record<string, AggregateKeyStat>;
  selectedKey?: string | null;
  onSelectKey?: (key: string) => void;
  compact?: boolean;
}

const HEATMAP_STYLES: Record<
  KeyHeatmapTier,
  { bg: string; border: string; text: string }
> = {
  nodata: {
    bg: '#181B22',
    border: '#272C37',
    text: '#7A8396',
  },
  fast: {
    bg: 'rgba(52, 168, 108, 0.18)',
    border: 'rgba(74, 201, 134, 0.48)',
    text: '#9BE5BC',
  },
  slow: {
    bg: 'rgba(217, 155, 44, 0.2)',
    border: 'rgba(235, 178, 66, 0.52)',
    text: '#F5D38E',
  },
  error: {
    bg: 'rgba(220, 74, 74, 0.22)',
    border: 'rgba(248, 113, 113, 0.58)',
    text: '#FCA5A5',
  },
};

export function VirtualKeyboard({
  mode,
  language = 'en',
  nextKey = null,
  wrongKey = null,
  keyStats = {},
  selectedKey = null,
  onSelectKey,
  compact = false,
}: VirtualKeyboardProps) {
  const t = UI_TEXT[language];
  const tierLabels = KEY_TIER_LABELS[language];

  const normNext = nextKey !== null ? normalizeKey(nextKey) : null;
  const diacriticInfo = normNext !== null ? getPolishDiacriticInfo(normNext) : null;
  const targetBaseKey = diacriticInfo ? diacriticInfo.baseKey : normNext;
  const needsRightAlt = diacriticInfo !== null;

  const normWrongBase = wrongKey !== null ? getBaseKeyForChar(wrongKey) : null;
  const normSelected = selectedKey !== null ? getBaseKeyForChar(selectedKey) : null;

  const activeFingerId = normNext !== null ? getFingerForKey(normNext) : null;
  const activeFingerMeta = activeFingerId ? FINGER_META[activeFingerId] : null;

  // Roll up Polish diacritic telemetry onto base QWERTY keys so the heatmap stays clean
  const rolledKeyStats = useMemo(
    () => (mode === 'heatmap' ? rollUpKeyStatsForKeyboard(keyStats) : keyStats),
    [mode, keyStats]
  );

  // Authentic physical QWERTY stagger: A sits ~0.25u right of Q, Z sits ~0.65u right of Q
  const rowContainerClasses = [
    'pl-0 pr-[8.5%]',
    'pl-[2.5%] pr-0',
    'pl-[6.5%] pr-[4%]',
    'justify-center pl-[12%]',
  ];

  return (
    <div className="mx-auto w-full max-w-[780px] space-y-3" data-testid={`virtual-keyboard-${mode}`}>
      {/* Glanceable Finger Cue directly above the keyboard in Guide mode */}
      {mode === 'guide' && activeFingerMeta && activeFingerId && normNext !== null && (
        <div
          data-testid="finger-guide-cue"
          className="flex flex-wrap items-center justify-between gap-3 px-0.5"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs"
              style={{ backgroundColor: activeFingerMeta.accentHex }}
              aria-hidden="true"
            />
            {diacriticInfo ? (
              <span className="font-mono text-sm font-semibold tracking-wide text-[#E6EAF2]">
                <span className="text-[#E2B714]">
                  {getRightThumbLabel(language).toUpperCase()} (Alt)
                </span>
                <span className="mx-1.5 text-[#5E677A]">+</span>
                <span style={{ color: activeFingerMeta.textTint }}>
                  {getFingerLabel(diacriticInfo.finger, language).toUpperCase()} (
                  {diacriticInfo.baseKey.toUpperCase()})
                </span>
                <span className="mx-2 text-[#5E677A]">→</span>
                <span className="text-[#E6EAF2]">{diacriticInfo.char}</span>
              </span>
            ) : (
              <span className="font-mono text-sm font-semibold tracking-wide text-[#E6EAF2]">
                <span style={{ color: activeFingerMeta.textTint }}>
                  {getFingerLabel(activeFingerId, language).toUpperCase()}
                </span>
                <span className="mx-2 text-[#4A5263]">—</span>
                <span className="text-[#E6EAF2]">{getDisplayKeyLabel(normNext, language)}</span>
              </span>
            )}
            {activeFingerMeta.isRehabFocus && !diacriticInfo && (
              <span className="text-xs text-[#8D96A8]">{t.rehabFocusFinger}</span>
            )}
          </div>

          {/* Subtle 8-finger schematic indicator showing which finger is active */}
          <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
            {ORDERED_FINGERS.map((fid, idx) => {
              const meta = FINGER_META[fid];
              const isCurrent = fid === activeFingerId;
              return (
                <div
                  key={fid}
                  className={`flex items-center ${idx === 4 ? 'ml-3' : ''}`}
                >
                  <div
                    title={getFingerLabel(fid, language)}
                    className="h-2.5 w-5 rounded-xs transition-transform duration-150"
                    style={{
                      backgroundColor: isCurrent ? meta.accentHex : '#232833',
                      transform: isCurrent ? 'scaleY(1.45)' : 'scaleY(1)',
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Heatmap Legend when in Heatmap mode */}
      {mode === 'heatmap' && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-0.5 text-xs text-[#8D96A8]">
          <span>{onSelectKey ? t.heatmapClickHint : t.heatmapOverviewHint}</span>
          <div className="flex flex-wrap items-center gap-4">
            {(['fast', 'slow', 'error', 'nodata'] as KeyHeatmapTier[]).map((tier) => (
              <span key={tier} className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-xs border"
                  style={{
                    backgroundColor: HEATMAP_STYLES[tier].bg,
                    borderColor: HEATMAP_STYLES[tier].border,
                  }}
                  aria-hidden="true"
                />
                <span>{tierLabels[tier].long}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* QWERTY Rows (including Right Alt / Option beside Spacebar) */}
      <div className="flex w-full flex-col gap-1.5 rounded-xl border border-[#222731] bg-[#14171D] p-2.5 sm:p-4">
        {KEYBOARD_ROWS.map((row, rowIdx) => (
          <div
            key={rowIdx}
            className={`flex items-center gap-1 sm:gap-1.5 ${rowContainerClasses[rowIdx] ?? ''}`}
          >
            {row.map((def) => {
              const finger = FINGER_META[def.finger];
              const isSpace = def.key === ' ';
              const isRightAlt = Boolean(def.isRightAlt);

              const isNextBase = mode === 'guide' && targetBaseKey === def.key;
              const isNextRightAlt = mode === 'guide' && isRightAlt && needsRightAlt;
              const isNext = isNextBase || isNextRightAlt;
              const isWrong =
                mode === 'guide' &&
                !isRightAlt &&
                normWrongBase === def.key &&
                (!isNext || needsRightAlt);
              const isSelected = mode === 'heatmap' && !isRightAlt && normSelected === def.key;

              const stat = !isRightAlt ? rolledKeyStats[def.key] : undefined;
              const avgMs =
                stat && stat.latencySamples > 0
                  ? Math.round(stat.totalLatencyMs / stat.latencySamples)
                  : 0;
              const tier: KeyHeatmapTier = stat
                ? classifyKeyTier(stat.attempts, stat.errors, avgMs)
                : 'nodata';

              let bgStyle = '#1A1E26';
              let borderStyle = '#2A303D';
              let textStyle = '#B7C0D0';

              if (mode === 'guide') {
                bgStyle = '#1A1E26';
                borderStyle = isRightAlt ? 'rgba(226, 183, 20, 0.28)' : finger.borderTint;
                textStyle = isRightAlt ? '#9AA3B5' : '#C8D0DF';

                if (isNextRightAlt) {
                  bgStyle = '#E2B714';
                  borderStyle = '#E2B714';
                  textStyle = '#111317';
                } else if (isNextBase) {
                  bgStyle = finger.accentHex;
                  borderStyle = finger.accentHex;
                  textStyle = '#111317';
                } else if (isWrong) {
                  bgStyle = 'rgba(239, 68, 68, 0.28)';
                  borderStyle = '#F87171';
                  textStyle = '#FEE2E2';
                }
              } else {
                const h = HEATMAP_STYLES[isRightAlt ? 'nodata' : tier];
                bgStyle = h.bg;
                borderStyle = isSelected ? '#E2B714' : h.border;
                textStyle = h.text;
              }

              const heightClass = compact ? 'h-10 sm:h-11' : 'h-10 sm:h-12';
              const sharedClass = `relative flex flex-col items-center justify-center rounded-md sm:rounded-lg border font-mono select-none transition-colors duration-100 ${heightClass}`;
              const widthStyle = isSpace
                ? { width: 'min(300px, 52%)' }
                : isRightAlt
                ? { width: 'min(108px, 22%)' }
                : { flex: '1 1 0%' };

              const keyLabel = isSpace ? t.spaceKeyLabel : def.label;
              const showDiacriticBadge = isNextBase && diacriticInfo !== null;

              const innerContent = (
                <>
                  {/* Finger zone top indicator bar in guide mode */}
                  {mode === 'guide' && !isNext && !isWrong && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1 right-1.5 left-1.5 h-[2px] rounded-full opacity-75 sm:right-2 sm:left-2"
                      style={{
                        backgroundColor: isRightAlt ? '#E2B714' : finger.accentHex,
                      }}
                    />
                  )}

                  {/* Tactile homing bumps on F and J */}
                  {def.isHomingBump && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-1.5 h-[2px] w-3 rounded-full"
                      style={{
                        backgroundColor: isNext ? '#111317' : '#E2B714',
                      }}
                    />
                  )}

                  <span
                    className={`leading-none ${
                      isSpace || isRightAlt
                        ? 'text-[10px] font-semibold tracking-wider sm:text-[11px]'
                        : 'text-xs font-semibold sm:text-sm'
                    }`}
                  >
                    {keyLabel}
                  </span>

                  {/* Subtle target diacritic badge on base key when Alt chord is active */}
                  {showDiacriticBadge && (
                    <span className="mt-0.5 text-[10px] font-bold leading-none text-[#111317]/80">
                      {diacriticInfo.char}
                    </span>
                  )}

                  {/* Show ms latency in heatmap mode when key has data */}
                  {mode === 'heatmap' && !isSpace && !isRightAlt && stat && stat.attempts > 0 && (
                    <span className="mt-0.5 text-[9px] leading-none tabular-nums opacity-85 sm:text-[10px]">
                      {avgMs > 0 ? `${avgMs}ms` : `${stat.errors}e`}
                    </span>
                  )}

                  {/* Explicit error marker in Strict Mode (never color-only) */}
                  {isWrong && (
                    <span
                      aria-hidden="true"
                      className={`absolute top-0.5 right-1 text-[10px] font-bold ${
                        isNextBase ? 'text-[#7F1D1D]' : 'text-[#FCA5A5]'
                      }`}
                    >
                      ×
                    </span>
                  )}
                </>
              );

              if (mode === 'heatmap' && onSelectKey && !isSpace && !isRightAlt) {
                return (
                  <button
                    key={def.key}
                    type="button"
                    data-key={def.key}
                    aria-label={`${def.label}, ${getFingerLabel(def.finger, language)}, ${tierLabels[tier].long}`}
                    aria-pressed={isSelected}
                    onClick={() => onSelectKey(def.key)}
                    className={`${sharedClass} cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E2B714]`}
                    style={{
                      ...widthStyle,
                      backgroundColor: bgStyle,
                      borderColor: borderStyle,
                      color: textStyle,
                      boxShadow: isSelected ? '0 0 0 1px #E2B714' : undefined,
                    }}
                  >
                    {innerContent}
                  </button>
                );
              }

              return (
                <div
                  key={def.key}
                  data-key={def.key}
                  data-next={isNext ? 'true' : undefined}
                  data-wrong={isWrong ? 'true' : undefined}
                  className={sharedClass}
                  style={{
                    ...widthStyle,
                    backgroundColor: bgStyle,
                    borderColor: borderStyle,
                    color: textStyle,
                  }}
                >
                  {innerContent}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Subtle finger zone legend under guide keyboard */}
      {mode === 'guide' && !compact && (
        <div className="mx-auto flex max-w-[780px] flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[#7D8699]">
          {ORDERED_FINGERS.map((fid) => {
            const meta = FINGER_META[fid];
            return (
              <span key={fid} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span
                  className="inline-block h-2 w-2 rounded-xs"
                  style={{ backgroundColor: meta.accentHex }}
                  aria-hidden="true"
                />
                <span>{FINGER_SHORT_LABELS[language][fid]}</span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
