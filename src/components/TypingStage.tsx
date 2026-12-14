import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  FINGER_META,
  getDisplayKeyLabel,
  getFingerForKey,
  getPolishDiacriticInfo,
} from '../data/keyboardMap';
import { computeAccuracy, computeMedian, computeWpm, isCleanLatencyRecord } from '../engine/metricsEngine';
import type { TypingSessionState } from '../engine/typingSession';
import { UI_TEXT, getFingerLabel, getRightThumbLabel } from '../i18n/translations';
import type { AppLanguage, HintMode } from '../types/typing';
import { InlineFingerHud } from './InlineFingerHud';

interface TypingStageProps {
  session: TypingSessionState;
  strictMode: boolean;
  hintMode: HintMode;
  language: AppLanguage;
  onRestart: () => void;
}

interface WordChunk {
  startIndex: number;
  chars: { char: string; index: number }[];
}

export function TypingStage({
  session,
  strictMode,
  hintMode,
  language,
  onRestart,
}: TypingStageProps) {
  const t = UI_TEXT[language];
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [caretPos, setCaretPos] = useState<{ x: number; y: number; h: number }>({
    x: 0,
    y: 4,
    h: 34,
  });
  const [scrollOffsetY, setScrollOffsetY] = useState(0);

  // Split prompt into word chunks so lines never wrap mid-word
  const wordChunks = useMemo<WordChunk[]>(() => {
    const chunks: WordChunk[] = [];
    let currentChars: { char: string; index: number }[] = [];
    let startIndex = 0;

    for (let i = 0; i < session.prompt.length; i++) {
      const ch = session.prompt[i];
      currentChars.push({ char: ch, index: i });
      if (ch === ' ') {
        chunks.push({ startIndex, chars: currentChars });
        currentChars = [];
        startIndex = i + 1;
      }
    }
    if (currentChars.length > 0) {
      chunks.push({ startIndex, chars: currentChars });
    }
    return chunks;
  }, [session.prompt]);

  // Measure active character position for compositor-only smooth caret transform
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateCaret = () => {
      const targetIdx = Math.min(session.cursor, Math.max(0, session.prompt.length - 1));
      const el = container.querySelector<HTMLElement>(`[data-char-index="${targetIdx}"]`);
      if (!el) return;

      const x = session.cursor >= session.prompt.length ? el.offsetLeft + el.offsetWidth : el.offsetLeft;
      const y = el.offsetTop;
      const h = el.offsetHeight || 34;

      setCaretPos({ x, y, h });

      // Keep active line cleanly aligned in an exact 3-line window (3 * 48px = 144px)
      const lineStep = 48;
      if (y >= lineStep * 2) {
        setScrollOffsetY(Math.max(0, y - lineStep));
      } else {
        setScrollOffsetY(0);
      }
    };

    updateCaret();
    const ro = new ResizeObserver(updateCaret);
    ro.observe(container);
    return () => ro.disconnect();
  }, [session.cursor, session.prompt]);

  // Live metrics (accuracy-first mindset)
  const totalTyped = session.records.length;
  const correctCount = useMemo(
    () => session.records.filter((r) => r.correct).length,
    [session.records]
  );
  const accuracy = computeAccuracy(correctCount, totalTyped);

  const validLatencies = useMemo(
    () =>
      session.records
        .filter(isCleanLatencyRecord)
        .map((r) => r.latencyMs),
    [session.records]
  );
  const medianMs = computeMedian(validLatencies);

  const elapsedMs =
    session.startedAt && session.lastAcceptedAt
      ? Math.max(500, session.lastAcceptedAt - session.startedAt)
      : 0;
  const liveWpm = elapsedMs > 0 ? computeWpm(session.cursor, elapsedMs) : 0;

  const expectedChar = session.prompt[session.cursor] ?? '';
  const expectedFingerId = expectedChar ? getFingerForKey(expectedChar) : null;
  const expectedFinger = expectedFingerId ? FINGER_META[expectedFingerId] : null;
  const expectedDiacritic = expectedChar ? getPolishDiacriticInfo(expectedChar) : null;

  const hintsEnabled = hintMode !== 'off';
  const activeCaretColor = session.blockedWrongKey
    ? '#F87171'
    : hintsEnabled && expectedFinger
    ? expectedFinger.accentHex
    : '#E2B714';

  return (
    <section aria-label="Typing drill stage" className="w-full space-y-3">
      {/* Live accuracy-first metrics strip (clean unboxed tabular numerals) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          data-testid="live-metrics"
          className="flex flex-wrap items-center gap-3 font-mono text-sm tabular-nums text-[#8D96A8]"
        >
          <span>
            {t.accuracy}{' '}
            <strong
              className={`font-semibold ${
                accuracy >= 96
                  ? 'text-[#7BC98F]'
                  : accuracy >= 90
                  ? 'text-[#E2B714]'
                  : 'text-[#F87171]'
              }`}
            >
              {accuracy.toFixed(1)}%
            </strong>
          </span>
          <span aria-hidden="true" className="text-[#3A4150]">
            ·
          </span>
          <span>
            {t.median}{' '}
            <strong className="font-semibold text-[#E6EAF2]">
              {medianMs > 0 ? `${medianMs}ms` : '—'}
            </strong>
          </span>
          <span aria-hidden="true" className="text-[#3A4150]">
            ·
          </span>
          <span>
            {t.wpm} <strong className="font-semibold text-[#E6EAF2]">{liveWpm}</strong>
          </span>
          <span aria-hidden="true" className="text-[#3A4150]">
            ·
          </span>
          <span>
            {t.chars}{' '}
            <strong className="font-semibold text-[#CBD3E1]">
              {session.cursor}/{session.prompt.length}
            </strong>
          </span>
        </div>

        <button
          type="button"
          onClick={onRestart}
          aria-label={t.restartAria}
          className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-medium text-[#8D96A8] transition-colors hover:bg-[#1C2029] hover:text-[#E6EAF2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B714]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.restart}</span>
        </button>
      </div>

      {/* Tightly grouped Inline Finger HUD + Typing Prompt */}
      <div className="space-y-2">
        {hintsEnabled && (
          <InlineFingerHud
            nextKey={session.status !== 'finished' ? expectedChar || null : null}
            language={language}
          />
        )}

        {/* Main distraction-free prompt viewport (exact 3-line inner clip = 144px) */}
        <div
          data-testid="typing-prompt"
          data-status={session.status}
          data-cursor={session.cursor}
          className="rounded-xl border border-[#222731] bg-[#15181F] px-5 py-5 sm:px-7 sm:py-6"
        >
          <div className="relative h-[144px] overflow-hidden">
            <div
              ref={containerRef}
              className="relative select-none font-mono text-[21px] leading-[48px] tracking-[0.015em] transition-transform duration-150 ease-out sm:text-[26px]"
              style={{
                transform: `translate3d(0, -${scrollOffsetY}px, 0)`,
              }}
            >
              {/* Smooth sliding caret tinted by active finger when hints are enabled */}
              <span
                aria-hidden="true"
                data-testid="typing-caret"
                data-caret-color={activeCaretColor}
                className={`caret-smooth pointer-events-none absolute top-0 left-0 w-[2.5px] rounded-full ${
                  session.status === 'idle' ? 'caret-idle' : ''
                }`}
                style={{
                  backgroundColor: activeCaretColor,
                  height: `${Math.max(26, caretPos.h - 14)}px`,
                  transform: `translate3d(${caretPos.x - 1}px, ${caretPos.y + 7}px, 0)`,
                  transition:
                    'transform 85ms cubic-bezier(0.16, 1, 0.3, 1), background-color 100ms ease-out',
                }}
              />

              {/* Characters grouped by word */}
              <div className="flex flex-wrap">
                {wordChunks.map((chunk) => (
                  <span key={chunk.startIndex} className="inline-flex">
                    {chunk.chars.map(({ char, index }) => {
                      const isCurrent = index === session.cursor;
                      const isTyped = index < session.cursor;
                      const typedChar = session.typedChars[index];
                      const isPastError = isTyped && typedChar !== undefined && typedChar !== char;
                      const isStrictBlocked = isCurrent && strictMode && session.blockedWrongKey !== null;

                      let colorClass = 'text-[#5A6374]';
                      if (isTyped) {
                        colorClass = isPastError
                          ? 'text-[#F87171] underline decoration-[#F87171]/80 decoration-2 underline-offset-4'
                          : 'text-[#E6EAF2]';
                      } else if (isStrictBlocked) {
                        colorClass =
                          'rounded bg-[#F87171]/20 text-[#FCA5A5] underline decoration-[#F87171] decoration-2 underline-offset-4';
                      } else if (isCurrent) {
                        colorClass = 'text-[#E6EAF2]';
                      }

                      const activeUnderlineColor =
                        isCurrent && !isStrictBlocked && hintsEnabled && expectedFinger
                          ? expectedFinger.accentHex
                          : undefined;

                      return (
                        <span
                          key={index}
                          data-char-index={index}
                          data-active-char={isCurrent ? 'true' : undefined}
                          data-finger-color={activeUnderlineColor}
                          className={`inline-block whitespace-pre ${colorClass}`}
                          style={
                            activeUnderlineColor
                              ? {
                                  boxShadow: `inset 0 -2.5px 0 ${activeUnderlineColor}`,
                                }
                              : undefined
                          }
                        >
                          {char === ' ' && isStrictBlocked ? '␣' : char}
                        </span>
                      );
                    })}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Strict Mode / Start prompt feedback line (fixed height so layout never jumps) */}
      <div
        role="status"
        aria-live="polite"
        data-testid="typing-feedback"
        className="flex min-h-[24px] items-center justify-between gap-2 text-xs"
      >
        {session.blockedWrongKey && expectedFinger && expectedFingerId ? (
          expectedDiacritic ? (
            <p className="font-medium text-[#FCA5A5]">
              {t.wrongKeyPrefix}{' '}
              <span className="font-mono font-semibold text-[#F87171]">
                ‘{getDisplayKeyLabel(session.blockedWrongKey, language)}’
              </span>{' '}
              — {t.useCombo}{' '}
              <span className="text-[#E2B714]">{getRightThumbLabel(language)} (Alt)</span> +{' '}
              <span style={{ color: expectedFinger.textTint }}>
                {getFingerLabel(expectedDiacritic.finger, language)} ({expectedDiacritic.baseKey.toUpperCase()})
              </span>{' '}
              → <span className="font-mono font-semibold text-[#E6EAF2]">‘{expectedDiacritic.char}’</span>
            </p>
          ) : (
            <p className="font-medium text-[#FCA5A5]">
              {t.wrongKeyPrefix}{' '}
              <span className="font-mono font-semibold text-[#F87171]">
                ‘{getDisplayKeyLabel(session.blockedWrongKey, language)}’
              </span>{' '}
              — {t.pressWith}{' '}
              <span className="font-mono font-semibold text-[#E6EAF2]">
                ‘{getDisplayKeyLabel(expectedChar, language)}’
              </span>{' '}
              {t.withFinger}{' '}
              <span style={{ color: expectedFinger.textTint }}>
                {getFingerLabel(expectedFingerId, language)}
              </span>
            </p>
          )
        ) : session.status === 'idle' ? (
          <p className="text-[#788296]">
            {t.beginTypingHint1} <span className="font-mono text-[#CBD3E1]">F</span>
            {t.beginTypingHint2} <span className="font-mono text-[#CBD3E1]">J</span>.
          </p>
        ) : (
          <p className="text-[#788296]">{t.steadyCadenceHint}</p>
        )}

        <p className="hidden font-mono text-[11px] text-[#687285] sm:block">
          {t.tabEscHint}
        </p>
      </div>
    </section>
  );
}
