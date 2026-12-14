import { MODE_COPY, UI_TEXT } from '../i18n/translations';
import type { AppLanguage, RoundSummary } from '../types/typing';

interface HistoryViewProps {
  history: RoundSummary[];
  language: AppLanguage;
  onStartPractice: () => void;
}

function formatTimestamp(ts: number, lang: AppLanguage): string {
  try {
    return new Intl.DateTimeFormat(lang === 'pl' ? 'pl-PL' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

export function HistoryView({ history, language, onStartPractice }: HistoryViewProps) {
  const t = UI_TEXT[language];

  return (
    <section aria-label={t.sessionHistoryTitle} className="w-full space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#222630] pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-[#E6EAF2]">
            {t.sessionHistoryTitle}
          </h1>
          <p className="text-sm text-[#8D96A8]">{t.sessionHistorySub}</p>
        </div>
        <span className="font-mono text-xs tabular-nums text-[#7D8699]">
          {t.sessionCount(history.length)}
        </span>
      </div>

      {history.length === 0 ? (
        <div
          data-testid="history-empty"
          className="flex flex-col items-start gap-4 rounded-xl border border-[#222731] bg-[#15181F] p-8"
        >
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[#E6EAF2]">{t.noDrillsYet}</h2>
            <p className="max-w-md text-sm text-[#8D96A8]">{t.noDrillsDesc}</p>
          </div>
          <button
            type="button"
            onClick={onStartPractice}
            className="cursor-pointer whitespace-nowrap shrink-0 rounded-md bg-[#E2B714] px-4 py-2 text-xs font-semibold text-[#111317] transition-colors hover:bg-[#ECC637] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B714]"
          >
            {t.startFirstDrill}
          </button>
        </div>
      ) : (
        <div
          data-testid="history-table"
          className="overflow-x-auto rounded-lg border border-[#222731] bg-[#15181F]"
        >
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#222731] text-xs text-[#7D8699]">
                <th className="px-4 py-3 font-medium">{t.colMode}</th>
                <th className="px-4 py-3 text-right font-medium">{t.accuracy}</th>
                <th className="px-4 py-3 text-right font-medium">{t.colMedianMs}</th>
                <th className="px-4 py-3 text-right font-medium">{t.colNetWpm}</th>
                <th className="px-4 py-3 text-right font-medium">{t.colErrors}</th>
                <th className="px-4 py-3 font-medium">{t.colTopBottleneck}</th>
                <th className="px-4 py-3 text-right font-medium">{t.colCompleted}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E222C]">
              {history.map((round) => {
                const modeLabel = MODE_COPY[language][round.mode]?.label ?? round.mode;
                return (
                  <tr key={round.id} className="hover:bg-[#1A1E27]">
                    <td className="px-4 py-3 font-medium text-[#E6EAF2]">
                      <span>{modeLabel}</span>
                      <span className="ml-2 text-xs text-[#788296]">
                        {round.wordCount}
                        {t.wordsShort}
                      </span>
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${
                        round.accuracy >= 96
                          ? 'text-[#7BC98F]'
                          : round.accuracy >= 90
                          ? 'text-[#E2B714]'
                          : 'text-[#F87171]'
                      }`}
                    >
                      {round.accuracy.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#E6EAF2]">
                      {round.medianLatencyMs}ms
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#CBD3E1]">
                      {round.wpm}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#9AA3B5]">
                      {round.errorCount}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#E8B84B]">
                      {round.topBottleneckBigram ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#7D8699]">
                      {formatTimestamp(round.timestamp, language)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
