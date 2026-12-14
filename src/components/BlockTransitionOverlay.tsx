import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { formatMinutesLabel } from '../data/rehabSchedule';
import { MODE_COPY, UI_TEXT } from '../i18n/translations';
import type { AppLanguage, RehabBlockDef } from '../types/typing';

interface BlockTransitionOverlayProps {
  day: number;
  language: AppLanguage;
  completedStep: number;
  totalSteps: number;
  completedBlock: RehabBlockDef;
  nextBlock: RehabBlockDef;
  hintsVisible: boolean;
  onStartNextBlock: () => void;
  onExitSession: () => void;
}

function getBlockLabel(block: RehabBlockDef, day: number, lang: AppLanguage): string {
  const modeCopy = MODE_COPY[lang][block.mode];
  if (day <= 2 && block.mode === 'balanced-rehab' && block.id.endsWith('-step-1')) {
    return modeCopy.baselineLabel;
  }
  return modeCopy.label;
}

export function BlockTransitionOverlay({
  day,
  language,
  completedStep,
  totalSteps,
  completedBlock,
  nextBlock,
  hintsVisible,
  onStartNextBlock,
  onExitSession,
}: BlockTransitionOverlayProps) {
  const t = UI_TEXT[language];
  const completedLabel = getBlockLabel(completedBlock, day, language);
  const nextLabel = getBlockLabel(nextBlock, day, language);
  const nextReminder = MODE_COPY[language][nextBlock.mode].postureReminder;

  return (
    <section
      aria-label={completedLabel}
      data-testid="block-transition-overlay"
      className="mx-auto my-auto flex w-full max-w-2xl flex-col items-start gap-6 rounded-xl border border-[#282E3B] bg-[#15181F] p-7 sm:p-9"
    >
      <div className="flex items-center gap-2 text-xs font-medium text-[#7BC98F]">
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        <span>{t.blockCompleteLine(completedStep, totalSteps, completedLabel)}</span>
      </div>

      <div className="space-y-2">
        <p className="font-mono text-xs text-[#8D96A8]">
          {t.upNextLine(day, completedStep + 1, totalSteps)}
        </p>
        <h2 className="text-2xl font-semibold tracking-tight text-[#E6EAF2]">
          {t.nextBlockHeading(nextLabel, formatMinutesLabel(nextBlock.durationSec))}
        </h2>
        <p className="pt-1 text-sm leading-relaxed text-[#A4AEBF]">{nextReminder}</p>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs text-[#7D8699]">
        <span>{t.strictLockedTag}</span>
        <span aria-hidden="true">·</span>
        <span>{t.keyboardHintsTag(hintsVisible)}</span>
        <span aria-hidden="true">·</span>
        <span>{t.timerFirstKeyTag}</span>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="button"
          onClick={onStartNextBlock}
          className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 rounded-md bg-[#E2B714] px-4 py-2.5 text-xs font-semibold text-[#111317] transition-colors hover:bg-[#ECC637] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B714]"
        >
          <span>{t.startNextBlock}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onExitSession}
          className="cursor-pointer whitespace-nowrap shrink-0 rounded-md border border-[#2B313E] bg-[#181B22] px-3.5 py-2.5 text-xs font-medium text-[#9AA3B5] transition-colors hover:border-[#3A4252] hover:text-[#E6EAF2]"
        >
          {t.exitSession}
        </button>
      </div>
    </section>
  );
}
