import { Lock, Pause, Play, SkipForward, X } from 'lucide-react';
import { formatCountdown } from '../data/rehabSchedule';
import {
  getCurrentBlock,
  getOverallSessionProgress,
  type DailySessionState,
} from '../engine/dailySession';
import { HINT_MODE_LABELS, MODE_COPY, UI_TEXT } from '../i18n/translations';
import type { AppLanguage, HintMode, RehabBlockDef } from '../types/typing';

const HINT_MODES: HintMode[] = ['full', 'compact', 'off'];

interface DailySessionHudProps {
  dailySession: DailySessionState;
  language: AppLanguage;
  polishDiacritics: boolean;
  onTogglePause: () => void;
  onChangeHintMode: (mode: HintMode) => void;
  onTogglePolishDiacritics: () => void;
  onSkipBlock: () => void;
  onExitSession: () => void;
}

function getBlockLabel(block: RehabBlockDef, day: number, lang: AppLanguage): string {
  const modeCopy = MODE_COPY[lang][block.mode];
  if (day <= 2 && block.mode === 'balanced-rehab' && block.id.endsWith('-step-1')) {
    return modeCopy.baselineLabel;
  }
  return modeCopy.label;
}

export function DailySessionHud({
  dailySession,
  language,
  polishDiacritics,
  onTogglePause,
  onChangeHintMode,
  onTogglePolishDiacritics,
  onSkipBlock,
  onExitSession,
}: DailySessionHudProps) {
  const t = UI_TEXT[language];
  const block = getCurrentBlock(dailySession);
  const totalBlocks = dailySession.plan.blocks.length;
  const progressPct = getOverallSessionProgress(dailySession);
  const isPaused =
    dailySession.timerStatus === 'paused-manual' ||
    dailySession.timerStatus === 'paused-idle';

  const isTransition = dailySession.phase === 'block-transition';

  let statusHint: string = t.statusRunning;
  if (isTransition) {
    statusHint = t.statusTransition;
  } else if (dailySession.timerStatus === 'waiting-first-key') {
    statusHint = t.statusWaiting;
  } else if (dailySession.timerStatus === 'paused-idle') {
    statusHint = t.statusAutoPaused;
  } else if (dailySession.timerStatus === 'paused-manual') {
    statusHint = t.statusManualPaused;
  } else if (dailySession.timerStatus === 'finishing-word') {
    statusHint = t.statusFinishingWord;
  }

  return (
    <section
      aria-label={t.dailyHudAria}
      data-testid="daily-session-hud"
      className="w-full overflow-hidden rounded-xl border border-[#262B37] bg-[#15181F]"
    >
      {/* Minimalist top progress bar across full HUD width */}
      <div
        role="progressbar"
        aria-label={t.overallProgressAria}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progressPct)}
        className="h-1 w-full bg-[#1E232E]"
      >
        <div
          className="h-full bg-[#E2B714] transition-[width] duration-200 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-5">
        {/* Left: Block sequence, active block title, Strict Mode lock, status cue */}
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#8D96A8]">
            <span className="font-mono font-semibold text-[#E2B714]">
              {t.dayRatio(dailySession.day)}
            </span>
            <span aria-hidden="true" className="text-[#3E4554]">
              ·
            </span>
            <span className="font-semibold text-[#E6EAF2]">
              {t.stepLabel(dailySession.blockIndex + 1, totalBlocks)}:{' '}
              {getBlockLabel(block, dailySession.day, language)}
            </span>
            <span aria-hidden="true" className="text-[#3E4554]">
              ·
            </span>
            <span className="inline-flex items-center gap-1 text-[#9AA3B5]">
              <Lock className="h-3 w-3 text-[#E2B714]" aria-hidden="true" />
              <span>{t.strictShortOn}</span>
            </span>
          </div>
          <p
            data-testid="daily-timer-status"
            className={`text-xs ${
              isTransition
                ? 'font-medium text-[#7BC98F]'
                : dailySession.timerStatus === 'finishing-word'
                ? 'font-medium text-[#E2B714]'
                : isPaused
                ? 'text-[#E8B84B]'
                : 'text-[#7D8699]'
            }`}
          >
            {statusHint}
          </p>
        </div>

        {/* Right: Tabular countdown + subtle session controls */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div
            data-testid="daily-countdown"
            className={`font-mono text-2xl font-semibold tabular-nums tracking-tight ${
              isTransition || dailySession.timerStatus === 'finishing-word'
                ? 'text-[#7BC98F]'
                : isPaused
                ? 'text-[#E8B84B]'
                : 'text-[#E6EAF2]'
            }`}
          >
            {formatCountdown(dailySession.remainingMs)}
          </div>

          <div className="h-5 w-px bg-[#252A36]" aria-hidden="true" />

          <div className="flex flex-wrap items-center gap-1">
            {language === 'pl' && !isTransition && (
              <button
                type="button"
                aria-pressed={polishDiacritics}
                onClick={onTogglePolishDiacritics}
                className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap shrink-0 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E2B714] ${
                  polishDiacritics
                    ? 'border-[#E2B714]/45 bg-[#E2B714]/12 text-[#E2B714]'
                    : 'border-[#272C37] bg-[#1A1E26] text-[#9AA3B5] hover:border-[#3A4252] hover:text-[#E6EAF2]'
                }`}
              >
                <span>ą, ć, ł: {polishDiacritics ? 'ON' : 'OFF'}</span>
              </button>
            )}

            {!isTransition &&
              dailySession.timerStatus !== 'waiting-first-key' &&
              dailySession.timerStatus !== 'finishing-word' && (
                <button
                  type="button"
                  onClick={onTogglePause}
                  aria-label={isPaused ? t.resume : t.pause}
                  className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap shrink-0 rounded-md border border-[#272C37] bg-[#1A1E26] px-2.5 py-1.5 text-xs font-medium text-[#CBD3E1] transition-colors hover:border-[#3A4252] hover:text-[#E6EAF2] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E2B714]"
                >
                  {isPaused ? (
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{isPaused ? t.resume : t.pause}</span>
                </button>
              )}

            <div
              role="group"
              aria-label={t.hintsGroupAria}
              data-testid="hint-mode-selector"
              className="flex items-center gap-0.5 rounded-md border border-[#272C37] bg-[#1A1E26] p-0.5"
            >
              {HINT_MODES.map((mode) => {
                const active = dailySession.hintMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    data-hint-option={mode}
                    aria-pressed={active}
                    onClick={() => onChangeHintMode(mode)}
                    className={`cursor-pointer whitespace-nowrap shrink-0 rounded px-2 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E2B714] ${
                      active
                        ? mode === 'off'
                          ? 'bg-[#252A36] text-[#CBD3E1]'
                          : 'bg-[#252A36] text-[#E2B714]'
                        : 'text-[#8D96A8] hover:text-[#CBD3E1]'
                    }`}
                  >
                    {HINT_MODE_LABELS[language][mode]}
                  </button>
                );
              })}
            </div>

            {!isTransition && (
              <button
                type="button"
                onClick={onSkipBlock}
                aria-label={t.skipBlock}
                className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap shrink-0 rounded-md border border-[#272C37] bg-[#1A1E26] px-2.5 py-1.5 text-xs font-medium text-[#9AA3B5] transition-colors hover:border-[#3A4252] hover:text-[#E6EAF2] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E2B714]"
              >
                <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.skipBlock}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onExitSession}
              aria-label={t.exitSession}
              className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap shrink-0 rounded-md px-2 py-1.5 text-xs font-medium text-[#8D96A8] transition-colors hover:bg-[#222631] hover:text-[#FCA5A5] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E2B714]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t.exit}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Subtle block queue strip showing completed / active / upcoming blocks */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#1F242E] bg-[#13161C] px-4 py-2 text-[11px] sm:px-5">
        {dailySession.plan.blocks.map((b, idx) => {
          const isCurrent = idx === dailySession.blockIndex;
          const isPast = idx < dailySession.blockIndex;
          return (
            <span
              key={b.id}
              className={`whitespace-nowrap font-mono ${
                isCurrent
                  ? 'font-semibold text-[#E2B714]'
                  : isPast
                  ? 'text-[#7BC98F]'
                  : 'text-[#687285]'
              }`}
            >
              {isPast ? '✓ ' : `${idx + 1}. `}
              <span className="font-sans">{getBlockLabel(b, dailySession.day, language)}</span>
            </span>
          );
        })}
      </div>
    </section>
  );
}
