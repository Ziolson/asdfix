import { Lock, Unlock } from 'lucide-react';
import { DRILL_MODES } from '../engine/drillGenerator';
import { HINT_MODE_LABELS, MODE_COPY, UI_TEXT } from '../i18n/translations';
import type { DrillMode, HintMode, UserSettings } from '../types/typing';

interface ModeToolbarProps {
  settings: UserSettings;
  focusLabel: string;
  onChangeMode: (mode: DrillMode) => void;
  onChangeWordCount: (count: 15 | 25 | 40) => void;
  onToggleStrictMode: () => void;
  onChangeHintMode: (mode: HintMode) => void;
  onTogglePolishDiacritics: () => void;
}

const WORD_COUNTS: (15 | 25 | 40)[] = [15, 25, 40];
const HINT_MODES: HintMode[] = ['full', 'compact', 'off'];

export function ModeToolbar({
  settings,
  focusLabel,
  onChangeMode,
  onChangeWordCount,
  onToggleStrictMode,
  onChangeHintMode,
  onTogglePolishDiacritics,
}: ModeToolbarProps) {
  const lang = settings.language;
  const t = UI_TEXT[lang];
  const activeModeCopy = MODE_COPY[lang][settings.mode];

  return (
    <section aria-label={t.drillConfigAria} className="w-full space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222630] pb-3">
        {/* 4 Targeted Drill Modes */}
        <div
          role="tablist"
          aria-label={t.drillModeAria}
          className="flex flex-wrap items-center gap-1 rounded-lg bg-[#171A21] p-1"
        >
          {DRILL_MODES.map((mode) => {
            const active = settings.mode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeMode(mode.id)}
                className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E2B714] ${
                  active
                    ? 'bg-[#252A36] text-[#E6EAF2]'
                    : 'text-[#8D96A8] hover:text-[#CBD3E1]'
                }`}
              >
                {MODE_COPY[lang][mode.id].label}
              </button>
            );
          })}
        </div>

        {/* Length, Diacritics (PL only), Strict Mode, & 3-State Hint Mode Selector */}
        <div className="flex flex-wrap items-center gap-2">
          {lang === 'pl' && (
            <button
              type="button"
              data-testid="polish-diacritics-toggle"
              aria-pressed={settings.polishDiacritics}
              onClick={onTogglePolishDiacritics}
              className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E2B714] ${
                settings.polishDiacritics
                  ? 'border-[#E2B714]/45 bg-[#E2B714]/12 text-[#E2B714]'
                  : 'border-[#272C37] bg-[#171A21] text-[#9AA3B5] hover:border-[#363D4E] hover:text-[#E6EAF2]'
              }`}
            >
              <span>
                {t.polishDiacriticsLabel}:{' '}
                <strong className="font-mono font-semibold">
                  {settings.polishDiacritics ? 'ON' : 'OFF'}
                </strong>
              </span>
            </button>
          )}

          <div
            role="group"
            aria-label={t.drillLengthAria}
            className="flex items-center gap-0.5 rounded-lg bg-[#171A21] p-1"
          >
            {WORD_COUNTS.map((count) => {
              const active = settings.wordCount === count;
              return (
                <button
                  key={count}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeWordCount(count)}
                  className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-2.5 py-1.5 font-mono text-xs tabular-nums transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E2B714] ${
                    active
                      ? 'bg-[#252A36] text-[#E2B714]'
                      : 'text-[#8D96A8] hover:text-[#CBD3E1]'
                  }`}
                >
                  {count}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={settings.strictMode}
            onClick={onToggleStrictMode}
            className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E2B714] ${
              settings.strictMode
                ? 'border-[#E2B714]/40 bg-[#E2B714]/10 text-[#E2B714]'
                : 'border-[#272C37] bg-[#171A21] text-[#8D96A8] hover:text-[#CBD3E1]'
            }`}
          >
            {settings.strictMode ? (
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {t.strictPrefix}: {settings.strictMode ? t.strictOn : t.strictOff}
            </span>
          </button>

          {/* 3-State Hint Mode Selector: Full / Compact / Off */}
          <div
            role="group"
            aria-label={t.hintsGroupAria}
            data-testid="hint-mode-selector"
            className="flex items-center gap-0.5 rounded-lg border border-[#272C37] bg-[#171A21] p-0.5"
          >
            {HINT_MODES.map((mode) => {
              const active = settings.hintMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  data-hint-option={mode}
                  aria-pressed={active}
                  onClick={() => onChangeHintMode(mode)}
                  className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E2B714] ${
                    active
                      ? mode === 'off'
                        ? 'bg-[#252A36] text-[#CBD3E1]'
                        : 'bg-[#252A36] text-[#E2B714]'
                      : 'text-[#8D96A8] hover:text-[#CBD3E1]'
                  }`}
                >
                  {HINT_MODE_LABELS[lang][mode]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quiet, unboxed contextual habit cue */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8D96A8]">
        <p className="text-[#A4AEBF]">{focusLabel}</p>
        <p className="text-[#788296]">{activeModeCopy.anchorCue}</p>
      </div>
    </section>
  );
}
