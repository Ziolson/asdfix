import { DaySelectorPopover } from './DaySelectorPopover';
import { getNavLabel, UI_TEXT } from '../i18n/translations';
import type { AppLanguage, AppView, DailyRehabProgress } from '../types/typing';

interface HeaderProps {
  activeView: AppView;
  language: AppLanguage;
  dailyProgress: DailyRehabProgress;
  isDailySessionActive: boolean;
  activeSessionDay: number | null;
  onSelectView: (view: AppView) => void;
  onChangeLanguage: (lang: AppLanguage) => void;
  onSelectDay: (day: number) => void;
  onStartDailyRehab: (day?: number) => void;
}

const NAV_IDS: AppView[] = ['practice', 'heatmap', 'history'];

export function Header({
  activeView,
  language,
  dailyProgress,
  isDailySessionActive,
  activeSessionDay,
  onSelectView,
  onChangeLanguage,
  onSelectDay,
  onStartDailyRehab,
}: HeaderProps) {
  const t = UI_TEXT[language];

  return (
    <header className="w-full border-b border-[#232730] bg-[#111317]/95">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-3 sm:flex-nowrap sm:gap-5 sm:px-6 sm:py-3.5">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectView('practice')}
          className="cursor-pointer whitespace-nowrap shrink-0 text-left text-base font-semibold tracking-tight text-[#E6EAF2] transition-colors hover:text-[#E2B714] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E2B714] sm:text-lg"
        >
          ASDFix
        </button>

        {/* Zone 2: Clean single-line text navigation */}
        <nav aria-label={t.primaryNavAria} className="flex items-center gap-3 sm:gap-5">
          {NAV_IDS.map((id) => {
            const isActive = activeView === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectView(id)}
                className={`cursor-pointer whitespace-nowrap shrink-0 border-b-2 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E2B714] sm:text-sm ${
                  isActive
                    ? 'border-[#E2B714] text-[#E6EAF2]'
                    : 'border-transparent text-[#8D96A8] hover:text-[#E6EAF2]'
                }`}
              >
                {getNavLabel(id, language)}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language Switcher (PL/EN) + Day Selector + Daily Rehab CTA */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div
            role="group"
            aria-label={t.languageToggleAria}
            data-testid="language-switcher"
            className="flex items-center rounded-md border border-[#2B313E] bg-[#171A21] p-0.5 font-mono text-[11px]"
          >
            {(['pl', 'en'] as AppLanguage[]).map((langOption) => {
              const active = language === langOption;
              return (
                <button
                  key={langOption}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeLanguage(langOption)}
                  className={`cursor-pointer whitespace-nowrap shrink-0 rounded px-2 py-1 font-semibold uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E2B714] ${
                    active
                      ? 'bg-[#252A36] text-[#E2B714]'
                      : 'text-[#8D96A8] hover:text-[#E6EAF2]'
                  }`}
                >
                  {langOption.toUpperCase()}
                </button>
              );
            })}
          </div>

          <DaySelectorPopover
            progress={dailyProgress}
            language={language}
            onSelectDay={onSelectDay}
            onStartDay={(day) => onStartDailyRehab(day)}
          />

          {isDailySessionActive && activeSessionDay !== null ? (
            <button
              type="button"
              onClick={() => onSelectView('practice')}
              className="cursor-pointer whitespace-nowrap shrink-0 rounded-md border border-[#E2B714]/50 bg-[#E2B714]/15 px-2.5 py-1.5 text-xs font-semibold text-[#E2B714] transition-colors hover:bg-[#E2B714]/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B714] sm:px-3 sm:py-2"
            >
              <span className="hidden lg:inline">
                {t.dailyRehabActiveDesktop(activeSessionDay)}
              </span>
              <span className="lg:hidden">{t.dailyRehabActiveMobile(activeSessionDay)}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onStartDailyRehab(dailyProgress.selectedDay)}
              className="cursor-pointer whitespace-nowrap shrink-0 rounded-md bg-[#E2B714] px-2.5 py-1.5 text-xs font-semibold text-[#111317] transition-colors duration-150 hover:bg-[#ECC637] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B714] sm:px-3 sm:py-2"
            >
              <span className="hidden lg:inline">
                {t.startDailyRehabDesktop(dailyProgress.selectedDay)}
              </span>
              <span className="lg:hidden">{t.startDailyRehabMobile}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
