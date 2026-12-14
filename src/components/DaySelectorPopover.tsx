import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import {
  REHAB_SCHEDULE,
  formatMinutesLabel,
  getDayPlan,
  getTotalDayDurationSec,
} from '../data/rehabSchedule';
import { MODE_COPY, UI_TEXT, getPhaseLabel } from '../i18n/translations';
import type { AppLanguage, DailyRehabProgress, RehabBlockDef } from '../types/typing';

interface DaySelectorPopoverProps {
  progress: DailyRehabProgress;
  language: AppLanguage;
  onSelectDay: (day: number) => void;
  onStartDay: (day: number) => void;
}

function getLocalizedBlockLabel(block: RehabBlockDef, day: number, lang: AppLanguage): string {
  const modeCopy = MODE_COPY[lang][block.mode];
  if (day <= 2 && block.mode === 'balanced-rehab' && block.id.endsWith('-step-1')) {
    return modeCopy.baselineLabel;
  }
  return modeCopy.label;
}

export function DaySelectorPopover({
  progress,
  language,
  onSelectDay,
  onStartDay,
}: DaySelectorPopoverProps) {
  const t = UI_TEXT[language];
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const selectedPlan = getDayPlan(progress.selectedDay);
  const completedCount = Object.keys(progress.completedDays).length;
  const isSelectedDone = Boolean(progress.completedDays[progress.selectedDay]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t.selectDayAria(progress.selectedDay)}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-[#2B313E] bg-[#181B22] px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#CBD3E1] transition-colors hover:border-[#3A4252] hover:text-[#E6EAF2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B714] sm:px-3 sm:py-2"
      >
        {isSelectedDone && (
          <Check className="h-3.5 w-3.5 text-[#7BC98F]" aria-hidden="true" />
        )}
        <span>{t.dayRatio(progress.selectedDay)}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[#8D96A8] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t.planTitle}
          data-testid="day-selector-popover"
          className="absolute right-0 z-50 mt-2 w-[312px] rounded-xl border border-[#2A303D] bg-[#161921] p-4 shadow-2xl sm:w-[356px]"
        >
          <div className="flex items-baseline justify-between border-b border-[#232833] pb-3">
            <div>
              <p className="text-sm font-semibold text-[#E6EAF2]">{t.planTitle}</p>
              <p className="text-xs text-[#8D96A8]">{t.planSubtitle(completedCount)}</p>
            </div>
          </div>

          {/* Compact 14-day grid with checkmarks */}
          <div
            role="listbox"
            aria-label={t.chooseDayAria}
            className="mt-3 grid grid-cols-7 gap-1.5"
          >
            {REHAB_SCHEDULE.map((plan) => {
              const completed = Boolean(progress.completedDays[plan.day]);
              const isSelected = progress.selectedDay === plan.day;

              return (
                <button
                  key={plan.day}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  aria-label={`${t.dayLabel(plan.day)}${completed ? t.dayCompletedSuffix : ''}`}
                  onClick={() => onSelectDay(plan.day)}
                  className={`relative flex h-9 cursor-pointer flex-col items-center justify-center rounded-md border font-mono text-xs tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E2B714] ${
                    isSelected
                      ? 'border-[#E2B714] bg-[#E2B714]/15 font-semibold text-[#E2B714]'
                      : completed
                      ? 'border-[#2B4739] bg-[#192821] text-[#9BE5BC] hover:border-[#3E6A53]'
                      : 'border-[#252A36] bg-[#1B1F28] text-[#9AA3B5] hover:border-[#363D4E] hover:text-[#E6EAF2]'
                  }`}
                >
                  <span>{plan.day}</span>
                  {completed && (
                    <Check
                      className="absolute top-0.5 right-0.5 h-2.5 w-2.5 text-[#7BC98F]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected Day Queue Preview */}
          <div className="mt-4 space-y-2 border-t border-[#232833] pt-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[#E6EAF2]">
                {t.dayLabel(selectedPlan.day)} · {getPhaseLabel(selectedPlan.day, language)}
              </span>
              <span className="font-mono whitespace-nowrap tabular-nums text-[#8D96A8]">
                {formatMinutesLabel(getTotalDayDurationSec(selectedPlan))}
              </span>
            </div>

            <p className="text-[11px] text-[#7D8699]">
              {t.strictLockedLine}{' '}
              <span className="text-[#CBD3E1]">
                {selectedPlan.hintsDefaultOn ? t.onLabel : t.offLabel}
              </span>
              {selectedPlan.day === 1
                ? t.capturesBaseline
                : selectedPlan.day === 7 || selectedPlan.day === 14
                ? t.comparesBaseline
                : ''}
            </p>

            <ol className="space-y-1 pt-1 text-xs text-[#A4AEBF]">
              {selectedPlan.blocks.map((block, idx) => (
                <li
                  key={block.id}
                  className="flex items-center justify-between gap-2 font-mono text-[11px]"
                >
                  <span className="font-sans text-[#CBD3E1]">
                    {idx + 1}. {getLocalizedBlockLabel(block, selectedPlan.day, language)}
                  </span>
                  <span className="whitespace-nowrap tabular-nums text-[#8D96A8]">
                    {formatMinutesLabel(block.durationSec)}
                  </span>
                </li>
              ))}
            </ol>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onStartDay(selectedPlan.day);
              }}
              className="mt-2 w-full cursor-pointer rounded-md bg-[#E2B714] px-3 py-2 text-xs font-semibold text-[#111317] transition-colors hover:bg-[#ECC637] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B714]"
            >
              {isSelectedDone
                ? t.replayDay(selectedPlan.day)
                : t.startDay(selectedPlan.day)}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
