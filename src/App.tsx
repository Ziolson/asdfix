import { useCallback, useEffect, useRef, useState } from 'react';
import { BlockTransitionOverlay } from './components/BlockTransitionOverlay';
import { DailySessionHud } from './components/DailySessionHud';
import { DailySessionSummaryView } from './components/DailySessionSummaryView';
import { Header } from './components/Header';
import { HeatmapView } from './components/HeatmapView';
import { HistoryView } from './components/HistoryView';
import { ModeToolbar } from './components/ModeToolbar';
import { RoundResults } from './components/RoundResults';
import { TypingStage } from './components/TypingStage';
import { VirtualKeyboard } from './components/VirtualKeyboard';
import { generateDrill } from './engine/drillGenerator';
import {
  advanceToNextBlock,
  buildDailySessionSummary,
  createDailySession,
  createDay1BaselineSnapshot,
  finishCurrentBlock,
  getCurrentBlock,
  getNextBlock,
  isAtGracefulWordBoundary,
  recordDailyKeypress,
  tickDailySession,
  toggleDailyPause,
  type DailySessionState,
} from './engine/dailySession';
import { buildRoundSummary, mergeStats } from './engine/metricsEngine';
import {
  createInitialSession,
  extractTypingKeyFromEvent,
  processTypingInput,
  type TypingSessionState,
} from './engine/typingSession';
import { UI_TEXT } from './i18n/translations';
import type {
  AppLanguage,
  AppView,
  DailyRehabProgress,
  DailySessionSummary,
  DrillMode,
  DrillPackResult,
  HintMode,
  PersistentStats,
  RoundSummary,
  UserSettings,
} from './types/typing';
import {
  clearPersistentStats,
  loadDailyRehabProgress,
  loadPersistentStats,
  loadUserSettings,
  saveDailyRehabProgress,
  savePersistentStats,
  saveUserSettings,
} from './utils/storage';

const DAILY_BLOCK_PROMPT_WORDS = 25;

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('practice');
  const [settings, setSettings] = useState<UserSettings>(() => loadUserSettings());
  const [stats, setStats] = useState<PersistentStats>(() => loadPersistentStats());
  const [dailyProgress, setDailyProgress] = useState<DailyRehabProgress>(() =>
    loadDailyRehabProgress()
  );

  // Active Daily Rehab Session (null when user is in standalone Practice mode)
  const [dailySession, setDailySession] = useState<DailySessionState | null>(null);
  const [dailySummary, setDailySummary] = useState<DailySessionSummary | null>(null);

  const [drill, setDrill] = useState<DrillPackResult>(() =>
    generateDrill(settings.mode, settings.wordCount, stats.keyStats, Math.random, {
      language: settings.language,
      polishDiacritics: settings.polishDiacritics,
    })
  );
  const [session, setSession] = useState<TypingSessionState>(() =>
    createInitialSession(drill.text)
  );
  const [lastSummary, setLastSummary] = useState<RoundSummary | null>(null);

  // Refs for fresh state inside the global keyboard & timer listeners
  const stateRef = useRef({
    activeView,
    settings,
    stats,
    dailyProgress,
    dailySession,
    dailySummary,
    drill,
    session,
    lastSummary,
  });
  stateRef.current = {
    activeView,
    settings,
    stats,
    dailyProgress,
    dailySession,
    dailySummary,
    drill,
    session,
    lastSummary,
  };

  useEffect(() => {
    saveUserSettings(settings);
    document.documentElement.lang = settings.language;
  }, [settings]);

  useEffect(() => {
    saveDailyRehabProgress(dailyProgress);
  }, [dailyProgress]);

  const startFreshDrill = useCallback(
    (
      nextMode?: DrillMode,
      nextWordCount?: 15 | 25 | 40,
      latestStats?: PersistentStats,
      langOverride?: AppLanguage,
      diacriticsOverride?: boolean
    ) => {
      const curSettings = stateRef.current.settings;
      const targetMode = nextMode ?? curSettings.mode;
      const targetCount = nextWordCount ?? curSettings.wordCount;
      const targetLang = langOverride ?? curSettings.language;
      const targetDiacritics = diacriticsOverride ?? curSettings.polishDiacritics;
      const keyStats = (latestStats ?? stateRef.current.stats).keyStats;
      const generated = generateDrill(targetMode, targetCount, keyStats, Math.random, {
        language: targetLang,
        polishDiacritics: targetDiacritics,
      });
      setDrill(generated);
      setSession(createInitialSession(generated.text));
      setLastSummary(null);
      setActiveView('practice');
    },
    []
  );

  const repeatCurrentDrill = useCallback(() => {
    const currentPrompt = stateRef.current.drill.text;
    setSession(createInitialSession(currentPrompt));
    setLastSummary(null);
    setActiveView('practice');
  }, []);

  const finalizeDailySession = useCallback(
    (completedDailyState: DailySessionState, currentStats: PersistentStats) => {
      const nowWall = Date.now();
      const summary = buildDailySessionSummary(completedDailyState, nowWall);

      setDailySession(completedDailyState);
      setDailySummary(summary);

      // Persist completion record, advance suggested next day, and snapshot Day 1 baseline
      setDailyProgress((prev) => {
        const nextCompletedDays = {
          ...prev.completedDays,
          [summary.day]: {
            day: summary.day,
            completedAt: nowWall,
            activeTypingMs: summary.activeTypingMs,
            accuracy: summary.accuracy,
            targetMet: summary.targetMet,
            wpm: summary.wpm,
          },
        };

        const nextSelectedDay = summary.day < 14 ? summary.day + 1 : 14;
        const nextBaseline =
          summary.day === 1
            ? createDay1BaselineSnapshot(summary)
            : prev.day1Baseline;

        return {
          ...prev,
          selectedDay: nextSelectedDay,
          completedDays: nextCompletedDays,
          day1Baseline: nextBaseline,
        };
      });

      // Persist any unmerged partial prompt records at block end
      const curPromptSession = stateRef.current.session;
      if (curPromptSession.records.length > 0 && curPromptSession.status !== 'finished') {
        const curBlock = getCurrentBlock(completedDailyState);
        const partialSummary = buildRoundSummary({
          id: `daily-d${completedDailyState.day}-b${completedDailyState.blockIndex + 1}-${nowWall}`,
          mode: curBlock.mode,
          wordCount: DAILY_BLOCK_PROMPT_WORDS,
          strictMode: true,
          promptLength: Math.max(1, curPromptSession.cursor),
          startedAt: nowWall - Math.max(500, completedDailyState.activeTypingMs),
          finishedAt: nowWall,
          records: curPromptSession.records,
        });
        const merged = mergeStats(currentStats, curPromptSession.records, partialSummary);
        setStats(merged);
        savePersistentStats(merged);
      }
    },
    []
  );

  const startDailyRehab = useCallback((dayOverride?: number) => {
    const curSettings = stateRef.current.settings;
    const targetDay = dayOverride ?? stateRef.current.dailyProgress.selectedDay;
    const nextDaily = createDailySession(targetDay, curSettings.hintMode);
    const firstBlock = getCurrentBlock(nextDaily);
    const generated = generateDrill(
      firstBlock.mode,
      DAILY_BLOCK_PROMPT_WORDS,
      stateRef.current.stats.keyStats,
      Math.random,
      {
        language: curSettings.language,
        polishDiacritics: curSettings.polishDiacritics,
      }
    );

    setDailyProgress((prev) => ({ ...prev, selectedDay: nextDaily.day }));
    setDailySession(nextDaily);
    setDailySummary(null);
    setLastSummary(null);
    setDrill(generated);
    setSession(createInitialSession(generated.text));
    setActiveView('practice');
  }, []);

  const exitDailySession = useCallback(() => {
    setDailySession(null);
    setDailySummary(null);
    startFreshDrill();
  }, [startFreshDrill]);

  const handleAdvanceFromTransition = useCallback(() => {
    const curDaily = stateRef.current.dailySession;
    const curSettings = stateRef.current.settings;
    if (!curDaily || curDaily.phase !== 'block-transition') return;

    const nextDaily = advanceToNextBlock(curDaily);
    if (nextDaily.phase === 'session-summary') {
      finalizeDailySession(nextDaily, stateRef.current.stats);
      return;
    }

    const nextBlock = getCurrentBlock(nextDaily);
    const generated = generateDrill(
      nextBlock.mode,
      DAILY_BLOCK_PROMPT_WORDS,
      stateRef.current.stats.keyStats,
      Math.random,
      {
        language: curSettings.language,
        polishDiacritics: curSettings.polishDiacritics,
      }
    );
    setDailySession(nextDaily);
    setDrill(generated);
    setSession(createInitialSession(generated.text));
  }, [finalizeDailySession]);

  const handleSkipDailyBlock = useCallback(() => {
    const curDaily = stateRef.current.dailySession;
    if (!curDaily || curDaily.phase !== 'active') return;

    let latestStats = stateRef.current.stats;
    const curPromptSession = stateRef.current.session;
    if (curPromptSession.records.length > 0 && curPromptSession.status !== 'finished') {
      const nowWall = Date.now();
      const curBlock = getCurrentBlock(curDaily);
      const partialSummary = buildRoundSummary({
        id: `daily-d${curDaily.day}-b${curDaily.blockIndex + 1}-${nowWall}`,
        mode: curBlock.mode,
        wordCount: DAILY_BLOCK_PROMPT_WORDS,
        strictMode: true,
        promptLength: Math.max(1, curPromptSession.cursor),
        startedAt: nowWall - Math.max(500, curDaily.activeTypingMs),
        finishedAt: nowWall,
        records: curPromptSession.records,
      });
      latestStats = mergeStats(latestStats, curPromptSession.records, partialSummary);
      setStats(latestStats);
      savePersistentStats(latestStats);
      setSession(createInitialSession(curPromptSession.prompt));
    }

    const finished = finishCurrentBlock(curDaily, true);
    if (finished.phase === 'session-summary') {
      finalizeDailySession(finished, latestStats);
    } else {
      setDailySession(finished);
    }
  }, [finalizeDailySession]);

  const handleToggleDailyPause = useCallback(() => {
    setDailySession((prev) => (prev ? toggleDailyPause(prev, Date.now()) : null));
  }, []);

  const handleChangeDailyHintMode = useCallback((hintMode: HintMode) => {
    setDailySession((prev) => (prev ? { ...prev, hintMode } : null));
  }, []);

  const handleSelectDay = useCallback((day: number) => {
    setDailyProgress((prev) => ({ ...prev, selectedDay: day }));
  }, []);

  const handleChangeLanguage = useCallback(
    (nextLang: AppLanguage) => {
      const cur = stateRef.current;
      if (cur.settings.language === nextLang) return;
      setSettings((prev) => ({ ...prev, language: nextLang }));

      // Refresh active typing prompt to the newly chosen language without disturbing results/summary screens
      if (cur.dailySession && cur.dailySession.phase === 'active') {
        const curBlock = getCurrentBlock(cur.dailySession);
        const generated = generateDrill(
          curBlock.mode,
          DAILY_BLOCK_PROMPT_WORDS,
          cur.stats.keyStats,
          Math.random,
          { language: nextLang, polishDiacritics: cur.settings.polishDiacritics }
        );
        setDrill(generated);
        setSession(createInitialSession(generated.text));
      } else if (!cur.dailySession && cur.lastSummary === null) {
        const generated = generateDrill(
          cur.settings.mode,
          cur.settings.wordCount,
          cur.stats.keyStats,
          Math.random,
          { language: nextLang, polishDiacritics: cur.settings.polishDiacritics }
        );
        setDrill(generated);
        setSession(createInitialSession(generated.text));
      }
    },
    []
  );

  const handleTogglePolishDiacritics = useCallback(() => {
    const cur = stateRef.current;
    const nextDiacritics = !cur.settings.polishDiacritics;
    setSettings((prev) => ({ ...prev, polishDiacritics: nextDiacritics }));

    if (cur.dailySession && cur.dailySession.phase === 'active') {
      const curBlock = getCurrentBlock(cur.dailySession);
      const generated = generateDrill(
        curBlock.mode,
        DAILY_BLOCK_PROMPT_WORDS,
        cur.stats.keyStats,
        Math.random,
        { language: cur.settings.language, polishDiacritics: nextDiacritics }
      );
      setDrill(generated);
      setSession(createInitialSession(generated.text));
    } else if (!cur.dailySession) {
      startFreshDrill(undefined, undefined, undefined, cur.settings.language, nextDiacritics);
    }
  }, [startFreshDrill]);

  const handleChangeMode = useCallback(
    (mode: DrillMode) => {
      setSettings((prev) => ({ ...prev, mode }));
      startFreshDrill(mode, undefined);
    },
    [startFreshDrill]
  );

  const handleChangeWordCount = useCallback(
    (wordCount: 15 | 25 | 40) => {
      setSettings((prev) => ({ ...prev, wordCount }));
      startFreshDrill(undefined, wordCount);
    },
    [startFreshDrill]
  );

  const handleToggleStrictMode = useCallback(() => {
    setSettings((prev) => ({ ...prev, strictMode: !prev.strictMode }));
  }, []);

  const handleChangeHintMode = useCallback((hintMode: HintMode) => {
    setSettings((prev) => ({ ...prev, hintMode }));
  }, []);

  const handleResetStats = useCallback(() => {
    const empty = clearPersistentStats();
    setStats(empty);
    const curSettings = stateRef.current.settings;
    if (!stateRef.current.dailySession && curSettings.mode === 'adaptive-weakness') {
      const generated = generateDrill(
        'adaptive-weakness',
        curSettings.wordCount,
        empty.keyStats,
        Math.random,
        {
          language: curSettings.language,
          polishDiacritics: curSettings.polishDiacritics,
        }
      );
      setDrill(generated);
      setSession(createInitialSession(generated.text));
      setLastSummary(null);
    }
  }, []);

  // Countdown timer interval for active Daily Rehab Sessions (auto-pauses after 10s inactivity)
  useEffect(() => {
    if (
      activeView !== 'practice' ||
      !dailySession ||
      dailySession.phase !== 'active' ||
      dailySession.timerStatus !== 'running'
    ) {
      return;
    }

    let lastTick = Date.now();
    const id = window.setInterval(() => {
      const nowWall = Date.now();
      const delta = nowWall - lastTick;
      lastTick = nowWall;

      const curDaily = stateRef.current.dailySession;
      if (!curDaily || curDaily.phase !== 'active' || curDaily.timerStatus !== 'running') {
        return;
      }

      const ticked = tickDailySession(curDaily, delta, nowWall);
      if (ticked.timerStatus === 'finishing-word') {
        const curSession = stateRef.current.session;
        if (isAtGracefulWordBoundary(curSession.prompt, curSession.cursor)) {
          const completed = finishCurrentBlock(ticked, true);
          if (completed.phase === 'session-summary') {
            finalizeDailySession(completed, stateRef.current.stats);
          } else {
            setDailySession(completed);
          }
          return;
        }
      }

      setDailySession(ticked);
    }, 250);

    return () => window.clearInterval(id);
  }, [
    activeView,
    dailySession?.phase,
    dailySession?.timerStatus,
    dailySession?.blockIndex,
    finalizeDailySession,
  ]);

  // Global keyboard-first typing & instant restart/transition handler
  // Supports Windows AltGr and macOS Option Polish diacritic chords seamlessly.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const {
        activeView: view,
        settings: curSettings,
        stats: curStats,
        dailySession: curDaily,
        dailySummary: curDailySummary,
        session: curSession,
        lastSummary: curSummary,
      } = stateRef.current;

      if (view !== 'practice') return;

      // Daily Session: Block Transition Overlay -> Enter or Space starts next block immediately
      if (curDaily && curDaily.phase === 'block-transition') {
        if (!event.ctrlKey && !event.metaKey && !event.altKey && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          handleAdvanceFromTransition();
        }
        return;
      }

      // Daily Session: Summary screen -> Enter starts next day
      if (curDaily && curDaily.phase === 'session-summary' && curDailySummary) {
        if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key === 'Enter') {
          event.preventDefault();
          const nextDay = curDailySummary.day < 14 ? curDailySummary.day + 1 : 14;
          startDailyRehab(nextDay);
        }
        return;
      }

      // Tab or Esc restarts current prompt (in standalone mode) or generates a fresh prompt in active daily block
      if (!event.ctrlKey && !event.metaKey && !event.altKey && (event.key === 'Tab' || event.key === 'Escape')) {
        event.preventDefault();
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        if (curDaily && curDaily.phase === 'active') {
          const curBlock = getCurrentBlock(curDaily);
          const refreshed = generateDrill(
            curBlock.mode,
            DAILY_BLOCK_PROMPT_WORDS,
            curStats.keyStats,
            Math.random,
            {
              language: curSettings.language,
              polishDiacritics: curSettings.polishDiacritics,
            }
          );
          setDrill(refreshed);
          setSession(createInitialSession(refreshed.text));
        } else {
          repeatCurrentDrill();
        }
        return;
      }

      // Standalone Results screen -> Enter launches next fresh drill
      if (!curDaily && curSummary !== null) {
        if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key === 'Enter') {
          event.preventDefault();
          startFreshDrill();
        }
        return;
      }

      // Extract printable typing key (including Windows AltGr & macOS Option Polish diacritics)
      // while ignoring standalone modifiers (Alt, AltGraph, Control, Shift, Meta, Dead) and OS shortcuts.
      const extractedKey = extractTypingKeyFromEvent(event);
      if (extractedKey === null) {
        return;
      }

      // Prevent Space from scrolling page or re-clicking a focused button
      if (extractedKey === ' ') {
        event.preventDefault();
      }

      if (
        document.activeElement instanceof HTMLButtonElement &&
        extractedKey.length === 1
      ) {
        document.activeElement.blur();
      }

      // Strict Mode is ALWAYS enforced during a Daily Rehab Session
      const effectiveStrict = curDaily ? true : curSettings.strictMode;
      const nowPerf = performance.now();
      const nowWall = Date.now();

      const nextSession = processTypingInput(
        curSession,
        extractedKey,
        effectiveStrict,
        nowPerf
      );

      if (nextSession === curSession) return;
      setSession(nextSession);

      // --- Daily Rehab Session keystroke pipeline ---
      if (curDaily && curDaily.phase === 'active') {
        const latestRecord =
          nextSession.records.length > curSession.records.length
            ? nextSession.records[nextSession.records.length - 1]
            : null;

        const nextDaily = latestRecord
          ? recordDailyKeypress(curDaily, latestRecord, nowWall)
          : curDaily;

        let latestStats = curStats;

        const promptFinished =
          nextSession.status === 'finished' && curSession.status !== 'finished';

        if (promptFinished) {
          const curBlock = getCurrentBlock(nextDaily);
          const startedPerf = nextSession.startedAt ?? nowPerf;
          const finishedPerf = nextSession.finishedAt ?? nowPerf;
          const segmentSummary = buildRoundSummary({
            id: `daily-d${nextDaily.day}-b${nextDaily.blockIndex + 1}-${nowWall}`,
            mode: curBlock.mode,
            wordCount: DAILY_BLOCK_PROMPT_WORDS,
            strictMode: true,
            promptLength: nextSession.prompt.length,
            startedAt: nowWall - Math.max(250, finishedPerf - startedPerf),
            finishedAt: nowWall,
            records: nextSession.records,
          });
          latestStats = mergeStats(curStats, nextSession.records, segmentSummary);
          setStats(latestStats);
          savePersistentStats(latestStats);
        }

        if (
          nextDaily.timerStatus === 'finishing-word' &&
          (promptFinished ||
            isAtGracefulWordBoundary(nextSession.prompt, nextSession.cursor))
        ) {
          const completedDaily = finishCurrentBlock(nextDaily, true);
          if (completedDaily.phase === 'session-summary') {
            finalizeDailySession(completedDaily, latestStats);
          } else {
            setDailySession(completedDaily);
          }
          return;
        }

        if (promptFinished) {
          const curBlock = getCurrentBlock(nextDaily);
          const nextPrompt = generateDrill(
            curBlock.mode,
            DAILY_BLOCK_PROMPT_WORDS,
            latestStats.keyStats,
            Math.random,
            {
              language: curSettings.language,
              polishDiacritics: curSettings.polishDiacritics,
            }
          );
          setDrill(nextPrompt);
          setSession(createInitialSession(nextPrompt.text));
        }

        setDailySession(nextDaily);
        return;
      }

      // --- Standalone Practice completion pipeline ---
      if (nextSession.status === 'finished' && curSession.status !== 'finished') {
        const startedPerf = nextSession.startedAt ?? nowPerf;
        const finishedPerf = nextSession.finishedAt ?? nowPerf;
        const summary = buildRoundSummary({
          id: `round-${nowWall}`,
          mode: curSettings.mode,
          wordCount: curSettings.wordCount,
          strictMode: curSettings.strictMode,
          promptLength: nextSession.prompt.length,
          startedAt: nowWall - Math.max(250, finishedPerf - startedPerf),
          finishedAt: nowWall,
          records: nextSession.records,
        });

        const updatedStats = mergeStats(curStats, nextSession.records, summary);
        setStats(updatedStats);
        savePersistentStats(updatedStats);
        setLastSummary(summary);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    finalizeDailySession,
    handleAdvanceFromTransition,
    repeatCurrentDrill,
    startDailyRehab,
    startFreshDrill,
  ]);

  const lang = settings.language;
  const t = UI_TEXT[lang];

  const nextExpectedChar =
    session.status !== 'finished' ? session.prompt[session.cursor] ?? null : null;

  const isDailyActive = dailySession !== null;
  const effectiveStrictMode = isDailyActive ? true : settings.strictMode;
  const effectiveHintMode: HintMode = isDailyActive
    ? dailySession.hintMode
    : settings.hintMode;

  const currentDailyBlock = dailySession ? getCurrentBlock(dailySession) : null;
  const upcomingDailyBlock = dailySession ? getNextBlock(dailySession) : null;

  return (
    <div className="flex min-h-screen flex-col bg-[#111317] text-[#E6EAF2]">
      <Header
        activeView={activeView}
        language={lang}
        dailyProgress={dailyProgress}
        isDailySessionActive={isDailyActive && dailySession.phase !== 'session-summary'}
        activeSessionDay={dailySession?.day ?? null}
        onSelectView={(v) => setActiveView(v)}
        onChangeLanguage={handleChangeLanguage}
        onSelectDay={handleSelectDay}
        onStartDailyRehab={startDailyRehab}
      />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-5 sm:px-6 sm:py-7">
        {activeView === 'practice' && (
          <div className="flex flex-1 flex-col gap-6">
            {/* Daily Rehab Session Mode vs Standalone Mode */}
            {isDailyActive ? (
              dailySession.phase === 'session-summary' && dailySummary ? (
                <DailySessionSummaryView
                  summary={dailySummary}
                  day1Baseline={dailyProgress.day1Baseline}
                  persistentStats={stats}
                  language={lang}
                  onStartDay={(d) => startDailyRehab(d)}
                  onBackToFreePractice={exitDailySession}
                />
              ) : (
                <>
                  <DailySessionHud
                    dailySession={dailySession}
                    language={lang}
                    polishDiacritics={settings.polishDiacritics}
                    onTogglePause={handleToggleDailyPause}
                    onChangeHintMode={handleChangeDailyHintMode}
                    onTogglePolishDiacritics={handleTogglePolishDiacritics}
                    onSkipBlock={handleSkipDailyBlock}
                    onExitSession={exitDailySession}
                  />

                  {dailySession.phase === 'block-transition' &&
                  currentDailyBlock &&
                  upcomingDailyBlock ? (
                    <BlockTransitionOverlay
                      day={dailySession.day}
                      language={lang}
                      completedStep={dailySession.blockIndex + 1}
                      totalSteps={dailySession.plan.blocks.length}
                      completedBlock={currentDailyBlock}
                      nextBlock={upcomingDailyBlock}
                      hintMode={dailySession.hintMode}
                      onStartNextBlock={handleAdvanceFromTransition}
                      onExitSession={exitDailySession}
                    />
                  ) : (
                    <div className="flex flex-1 flex-col justify-between gap-7">
                      <TypingStage
                        session={session}
                        strictMode={effectiveStrictMode}
                        hintMode={effectiveHintMode}
                        language={lang}
                        onRestart={() => {
                          if (!currentDailyBlock) return;
                          const refreshed = generateDrill(
                            currentDailyBlock.mode,
                            DAILY_BLOCK_PROMPT_WORDS,
                            stats.keyStats,
                            Math.random,
                            {
                              language: lang,
                              polishDiacritics: settings.polishDiacritics,
                            }
                          );
                          setDrill(refreshed);
                          setSession(createInitialSession(refreshed.text));
                        }}
                      />

                      {effectiveHintMode === 'full' ? (
                        <VirtualKeyboard
                          mode="guide"
                          language={lang}
                          nextKey={nextExpectedChar}
                          wrongKey={session.blockedWrongKey}
                        />
                      ) : effectiveHintMode === 'off' ? (
                        <div
                          data-testid="keyboard-hidden-notice"
                          className="mx-auto flex w-full max-w-[780px] items-center justify-between gap-4 rounded-xl border border-[#222731] bg-[#14171D] px-5 py-4 text-xs text-[#8D96A8]"
                        >
                          <span>{t.blindPhaseNotice(dailySession.day)}</span>
                          <button
                            type="button"
                            onClick={() => handleChangeDailyHintMode('compact')}
                            className="cursor-pointer whitespace-nowrap shrink-0 font-medium text-[#E2B714] hover:underline"
                          >
                            {t.peekHints}
                          </button>
                        </div>
                      ) : null}
                    </div>
                  )}
                </>
              )
            ) : (
              <>
                <ModeToolbar
                  settings={settings}
                  focusLabel={drill.focusLabel}
                  onChangeMode={handleChangeMode}
                  onChangeWordCount={handleChangeWordCount}
                  onToggleStrictMode={handleToggleStrictMode}
                  onChangeHintMode={handleChangeHintMode}
                  onTogglePolishDiacritics={handleTogglePolishDiacritics}
                />

                {lastSummary ? (
                  <RoundResults
                    summary={lastSummary}
                    persistentStats={stats}
                    language={lang}
                    onNextDrill={() => startFreshDrill()}
                    onRepeatDrill={repeatCurrentDrill}
                    onSwitchToAdaptive={() => handleChangeMode('adaptive-weakness')}
                  />
                ) : (
                  <div className="flex flex-1 flex-col justify-between gap-7">
                    <TypingStage
                      session={session}
                      strictMode={effectiveStrictMode}
                      hintMode={effectiveHintMode}
                      language={lang}
                      onRestart={repeatCurrentDrill}
                    />

                    {effectiveHintMode === 'full' ? (
                      <VirtualKeyboard
                        mode="guide"
                        language={lang}
                        nextKey={nextExpectedChar}
                        wrongKey={session.blockedWrongKey}
                      />
                    ) : effectiveHintMode === 'off' ? (
                      <div
                        data-testid="keyboard-hidden-notice"
                        className="mx-auto flex w-full max-w-[780px] items-center justify-between gap-4 rounded-xl border border-[#222731] bg-[#14171D] px-5 py-4 text-xs text-[#8D96A8]"
                      >
                        <span>{t.muscleMemoryNotice}</span>
                        <button
                          type="button"
                          onClick={() => handleChangeHintMode('full')}
                          className="cursor-pointer whitespace-nowrap shrink-0 font-medium text-[#E2B714] hover:underline"
                        >
                          {t.restoreGuide}
                        </button>
                      </div>
                    ) : null}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeView === 'heatmap' && (
          <HeatmapView
            stats={stats}
            language={lang}
            onResetStats={handleResetStats}
            onStartPractice={() => setActiveView('practice')}
          />
        )}

        {activeView === 'history' && (
          <HistoryView
            history={stats.history}
            language={lang}
            onStartPractice={() => setActiveView('practice')}
          />
        )}
      </main>
    </div>
  );
}
