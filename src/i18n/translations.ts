import type {
  AppLanguage,
  AppView,
  BigramSignalType,
  DrillMode,
  FingerId,
  HintMode,
  KeyHeatmapTier,
} from '../types/typing';

export const HINT_MODE_LABELS: Record<AppLanguage, Record<HintMode, string>> = {
  en: {
    full: 'Full',
    compact: 'Compact',
    off: 'Off',
  },
  pl: {
    full: 'Pełne',
    compact: 'Tylko palce',
    off: 'Wyłączone',
  },
};

export const FINGER_LABELS: Record<AppLanguage, Record<FingerId, string>> = {
  en: {
    'left-pinky': 'Left Pinky',
    'left-ring': 'Left Ring',
    'left-middle': 'Left Middle',
    'left-index': 'Left Index',
    'right-index': 'Right Index',
    'right-middle': 'Right Middle',
    'right-ring': 'Right Ring',
    'right-pinky': 'Right Pinky',
    thumb: 'Thumbs',
  },
  pl: {
    'left-pinky': 'Lewy mały',
    'left-ring': 'Lewy serdeczny',
    'left-middle': 'Lewy środkowy',
    'left-index': 'Lewy wskazujący',
    'right-index': 'Prawy wskazujący',
    'right-middle': 'Prawy środkowy',
    'right-ring': 'Prawy serdeczny',
    'right-pinky': 'Prawy mały',
    thumb: 'Kciuki',
  },
};

export const FINGER_SHORT_LABELS: Record<AppLanguage, Record<FingerId, string>> = {
  en: {
    'left-pinky': 'L-Pinky',
    'left-ring': 'L-Ring',
    'left-middle': 'L-Mid',
    'left-index': 'L-Index',
    'right-index': 'R-Index',
    'right-middle': 'R-Mid',
    'right-ring': 'R-Ring',
    'right-pinky': 'R-Pinky',
    thumb: 'Thumb',
  },
  pl: {
    'left-pinky': 'L-Mały',
    'left-ring': 'L-Serd',
    'left-middle': 'L-Środ',
    'left-index': 'L-Wsk',
    'right-index': 'P-Wsk',
    'right-middle': 'P-Środ',
    'right-ring': 'P-Serd',
    'right-pinky': 'P-Mały',
    thumb: 'Kciuk',
  },
};

export function getRightThumbLabel(lang: AppLanguage): string {
  return lang === 'pl' ? 'Prawy kciuk' : 'Right Thumb';
}

export function getFingerLabel(finger: FingerId, lang: AppLanguage): string {
  return FINGER_LABELS[lang][finger];
}

export function getFingerPairLabel(
  fromFinger: FingerId,
  toFinger: FingerId,
  lang: AppLanguage
): string {
  return `${FINGER_SHORT_LABELS[lang][fromFinger]} → ${FINGER_SHORT_LABELS[lang][toFinger]}`;
}

export const MODE_COPY: Record<
  AppLanguage,
  Record<
    DrillMode,
    {
      label: string;
      shortDesc: string;
      anchorCue: string;
      postureReminder: string;
      baselineLabel: string;
    }
  >
> = {
  en: {
    'left-reanchor': {
      label: 'Left Re-anchor',
      shortDesc: 'Anti-WASD pinky activation',
      anchorCue: 'Keep Left Index on F · Pinky owns A / Q / Z',
      postureReminder:
        'Keep left index anchored on F and activate your left pinky cleanly for A, Q, and Z — resist drifting to WASD.',
      baselineLabel: 'Left Re-anchor',
    },
    'right-anti-index': {
      label: 'Right Anti-Index',
      shortDesc: 'Index-to-outer rapid rolls',
      anchorCue: 'Keep Right Index on J · Roll outward to K / L / ;',
      postureReminder:
        'Keep right index anchored on J and roll outward across K, L, and ; with middle, ring, and pinky fingers.',
      baselineLabel: 'Right Anti-Index',
    },
    'balanced-rehab': {
      label: 'Balanced Rehab',
      shortDesc: 'Weak-finger weighted words',
      anchorCue: 'Smooth 10-finger flow · Prioritize zero errors',
      postureReminder:
        'Maintain relaxed wrists and an even 10-finger rhythm — aim for 96%+ accuracy over raw speed.',
      baselineLabel: 'Balanced Rehab (Baseline)',
    },
    'adaptive-weakness': {
      label: 'Adaptive Weakness',
      shortDesc: 'Targets your slowest keys',
      anchorCue: 'Targeted bottleneck repair from your telemetry',
      postureReminder:
        'Slow down slightly on your weakest keys and commit each key to its assigned home-row finger.',
      baselineLabel: 'Adaptive Weakness',
    },
  },
  pl: {
    'left-reanchor': {
      label: 'Lewa ręka (ASDF)',
      shortDesc: 'Aktywacja małego palca (anty-WASD)',
      anchorCue: 'Lewy wskazujący na F · Mały palec obsługuje A / Q / Z',
      postureReminder:
        'Trzymaj lewy wskazujący na F i świadomie aktywuj lewy mały palec na A, Q i Z — nie wracaj do układu WASD.',
      baselineLabel: 'Lewa ręka (ASDF)',
    },
    'right-anti-index': {
      label: 'Prawa ręka (anty-wskazujący)',
      shortDesc: 'Szybkie przejścia na zewnętrzne palce',
      anchorCue: 'Prawy wskazujący na J · Przechodź płynnie na K / L / ;',
      postureReminder:
        'Trzymaj prawy wskazujący na J i uruchamiaj środkowy, serdeczny oraz mały palec na K, L, ;, I, O, P.',
      baselineLabel: 'Prawa ręka (anty-wskazujący)',
    },
    'balanced-rehab': {
      label: 'Słowa rehabilitacyjne',
      shortDesc: 'Naturalne słowa wzmacniające słabe palce',
      anchorCue: 'Płynny rytm 10 palców · Priorytet: zero błędów',
      postureReminder:
        'Utrzymaj rozluźnione nadgarstki i równy rytm 10 palców — celuj w 96%+ dokładności zamiast surowego WPM.',
      baselineLabel: 'Słowa rehabilitacyjne (Baza)',
    },
    'adaptive-weakness': {
      label: 'Adaptacyjny (słabe klawisze)',
      shortDesc: 'Celuje w najwolniejsze klawisze',
      anchorCue: 'Ćwiczenia dobrane na podstawie Twojej telemetrii',
      postureReminder:
        'Zwolnij minimalnie na najsłabszych klawiszach i przypisz każdy z nich właściwemu palcowi z rzędu bazowego.',
      baselineLabel: 'Adaptacyjny (słabe klawisze)',
    },
  },
};

export const SIGNAL_LABELS: Record<AppLanguage, Record<BigramSignalType, string>> = {
  en: {
    'suspected-finger-hop': 'Suspected finger-hop',
    'same-finger-sfb': 'Same-finger (SFB)',
    'cross-hand-hesitation': 'Cross-hand hesitation',
    smooth: 'Smooth roll',
  },
  pl: {
    'suspected-finger-hop': 'Podejrzenie przeskoku',
    'same-finger-sfb': 'Ten sam palec (SFB)',
    'cross-hand-hesitation': 'Wahanie między rękami',
    smooth: 'Płynny ruch',
  },
};

export const KEY_TIER_LABELS: Record<
  AppLanguage,
  Record<KeyHeatmapTier, { short: string; long: string }>
> = {
  en: {
    fast: { short: 'Nominal', long: 'Fast & accurate' },
    slow: { short: 'Slow', long: 'Slow latency' },
    error: { short: 'Error-prone', long: 'Frequent errors' },
    nodata: { short: '—', long: 'No data' },
  },
  pl: {
    fast: { short: 'Prawidłowy', long: 'Szybki i celny' },
    slow: { short: 'Wolny', long: 'Wolny czas reakcji' },
    error: { short: 'Błędogenny', long: 'Częste błędy' },
    nodata: { short: '—', long: 'Brak danych' },
  },
};

export const PHASE_LABELS: Record<AppLanguage, Record<string, string>> = {
  en: {
    foundation: 'Foundation · Guided',
    isolation: 'Isolation · Guided',
    targeted: 'Targeted Repair · Guided',
    blind: 'Blind Muscle Memory',
    endurance: 'Endurance · Blind',
    consolidation: 'Consolidation · Blind',
  },
  pl: {
    foundation: 'Podstawy · Z podpowiedziami',
    isolation: 'Izolacja palców · Z podpowiedziami',
    targeted: 'Korekta braków · Z podpowiedziami',
    blind: 'Pamięć mięśniowa (bez podpowiedzi)',
    endurance: 'Wytrzymałość · Bez podpowiedzi',
    consolidation: 'Utrwalenie · Bez podpowiedzi',
  },
};

export function getDayPhaseKey(day: number): string {
  if (day <= 2) return 'foundation';
  if (day <= 5) return 'isolation';
  if (day <= 7) return 'targeted';
  if (day <= 10) return 'blind';
  if (day <= 12) return 'endurance';
  return 'consolidation';
}

export function getPhaseLabel(day: number, lang: AppLanguage): string {
  return PHASE_LABELS[lang][getDayPhaseKey(day)];
}

export function getNavLabel(view: AppView, lang: AppLanguage): string {
  const map: Record<AppLanguage, Record<AppView, string>> = {
    en: { practice: 'Practice', heatmap: 'Heatmap', history: 'History' },
    pl: { practice: 'Ćwiczenia', heatmap: 'Mapa ciepła', history: 'Historia' },
  };
  return map[lang][view];
}

export function getFocusLabel(
  mode: DrillMode,
  lang: AppLanguage,
  polishDiacritics: boolean,
  weakLabels?: string,
  usedAdaptiveFallback?: boolean
): string {
  if (lang === 'pl') {
    if (mode === 'left-reanchor') {
      return polishDiacritics
        ? 'Lewy mały (A, Z, Ą, Ż) + kotwica F (z polskimi znakami)'
        : 'Lewy mały (A, Z, S, W, X) + kotwica F (bez polskich znaków)';
    }
    if (mode === 'right-anti-index') {
      return polishDiacritics
        ? 'Prawy wskazujący (J/U/H/N/M) ↔ Zewnętrzne (K/L/I/O/P/Ł/Ó)'
        : 'Prawy wskazujący (J/U/H/N/M) ↔ Zewnętrzne (K/L/;/I/O/P/,/.)';
    }
    if (mode === 'balanced-rehab') {
      return polishDiacritics
        ? 'Słabe palce: Lewy mały, Prawy serdeczny i Prawy mały (z polskimi znakami)'
        : 'Słabe palce: Lewy mały, Prawy serdeczny i Prawy mały';
    }
    if (usedAdaptiveFallback || !weakLabels) {
      return 'Baza diagnostyczna (ukończ 1 rundę, aby odblokować dobór słabych klawiszy)';
    }
    return `Celowanie w najsłabsze klawisze: ${weakLabels}`;
  }

  if (mode === 'left-reanchor') return 'Left Pinky (A, Q, Z) + F Anchor';
  if (mode === 'right-anti-index') return 'Right Index (J/U/H/N/M) ↔ Outer (K/L/;/I/O/P/,/.)';
  if (mode === 'balanced-rehab') return 'Weak Fingers: Left Pinky, Right Ring & Right Pinky';
  if (usedAdaptiveFallback || !weakLabels) {
    return 'Diagnostic Baseline (complete 1 round to unlock custom targeting)';
  }
  return `Targeting Your Weakest Keys: ${weakLabels}`;
}

export const UI_TEXT = {
  en: {
    primaryNavAria: 'Primary navigation',
    languageToggleAria: 'Interface language',
    selectDayAria: (day: number) => `Select rehab day, currently Day ${day} of 14`,
    dayRatio: (day: number) => `Day ${day}/14`,
    dailyRehabActiveDesktop: (day: number) => `Daily Rehab Active (Day ${day}/14)`,
    dailyRehabActiveMobile: (day: number) => `Day ${day} Active`,
    startDailyRehabDesktop: (day: number) => `Start Daily Rehab (Day ${day}/14)`,
    startDailyRehabMobile: 'Start Rehab',
    planTitle: '14-Day Rehab Plan',
    planSubtitle: (done: number) => `${done}/14 days completed · Replay or jump to any day`,
    chooseDayAria: 'Choose day',
    dayLabel: (day: number) => `Day ${day}`,
    dayCompletedSuffix: ', completed',
    strictLockedLine: 'Strict Mode locked ON · Keyboard Hints',
    onLabel: 'ON',
    offLabel: 'OFF',
    capturesBaseline: ' · Captures Day 1 Baseline',
    comparesBaseline: ' · Compares vs Day 1 Baseline',
    replayDay: (day: number) => `Replay Day ${day}`,
    startDay: (day: number) => `Start Day ${day}`,
    drillConfigAria: 'Drill configuration',
    drillModeAria: 'Rehabilitation drill mode',
    drillLengthAria: 'Drill length',
    strictPrefix: 'Strict',
    strictOn: 'On',
    strictOff: 'Off',
    hideGuide: 'Hide Guide',
    showGuide: 'Show Guide',
    hintsGroupAria: 'Hint display mode',
    hintsPrefix: 'Hints',
    inlineHudAria: 'Inline finger guide',
    thumbSpaceLabel: 'Thumbs (Space)',
    polishDiacriticsLabel: 'Polskie znaki (ą, ć, ł...)',
    accuracy: 'Accuracy',
    median: 'Median',
    wpm: 'WPM',
    chars: 'Chars',
    restart: 'Restart',
    restartAria: 'Restart current drill',
    wrongKeyPrefix: 'Wrong key',
    pressWith: 'press',
    withFinger: 'with',
    useCombo: 'use',
    beginTypingHint1: 'Begin typing to start the round. Home row anchors: left index on',
    beginTypingHint2: ', right index on',
    steadyCadenceHint: 'Keep a steady cadence — smooth transitions beat frantic bursts.',
    tabEscHint: 'Tab / Esc to restart',
    rehabFocusFinger: '· Rehab focus finger',
    heatmapClickHint: 'Click any key to inspect latency and bigram bottlenecks',
    heatmapOverviewHint: 'Per-key latency and accuracy overview',
    spaceKeyLabel: 'SPACE',
    blindPhaseNotice: (day: number) =>
      `Blind muscle memory phase — keyboard hints are off by default for Day ${day}.`,
    peekHints: 'Peek at Hints',
    muscleMemoryNotice: 'Muscle memory mode — on-screen keyboard and finger guide are hidden.',
    restoreGuide: 'Restore Guide',
    // Round Results
    roundDiagnostics: 'Round Diagnostics',
    tokensLabel: 'tokens',
    strictModeTag: 'Strict mode',
    freeModeTag: 'Free mode',
    repeatSame: 'Repeat Same (Tab)',
    drillWeakest: 'Drill Weakest Keys',
    nextDrill: 'Next Drill (Enter)',
    mistakesWord: (n: number) => (n === 1 ? 'mistake' : 'mistakes'),
    keysWord: 'keys',
    medianLatency: 'Median Latency',
    rhythmSpread: (sd: number) => `Rhythm spread ±${sd}ms`,
    netSpeed: 'Net Speed',
    rawSpeed: (raw: number, sec: string) => `Raw ${raw} WPM · ${sec}s`,
    rehabFingerAcc: 'Rehab Finger Accuracy',
    rehabFingerSub: 'L-Pinky & R-Mid/Ring/Pinky',
    top5Bigrams: 'Top 5 Slowest Bigrams',
    suspectedHopsBadge: (n: number) =>
      n > 0 ? `${n} suspected ${n === 1 ? 'hop' : 'hops'}` : 'No finger-hops detected',
    noBigramsMsg: 'Not enough consecutive key transitions recorded in this round.',
    colTransition: 'Transition',
    colFingerRoll: 'Finger Roll',
    colAvg: 'Avg',
    colSignal: 'Signal',
    hopTip: (from: string, to: string) =>
      `Same-hand hesitation detected on ${from} → ${to}. Keep index fingers anchored and let outer fingers drop independently.`,
    top5Keys: 'Top 5 Slowest Keys',
    sortedByAvg: 'Sorted by Avg latency',
    noKeysMsg: 'No key bottleneck data recorded.',
    colKey: 'Key',
    colAssignedFinger: 'Assigned Finger',
    colErrors: 'Errors',
    colStatus: 'Status',
    keyboardHeatmap: 'Keyboard Heatmap',
    thisRound: 'This Round',
    allTime: 'All-Time',
    // Daily HUD
    dailyHudAria: 'Daily Rehab Session progress',
    overallProgressAria: 'Overall daily session progress',
    stepLabel: (cur: number, total: number) => `Step ${cur}/${total}`,
    strictShortOn: 'Strict ON',
    statusRunning: 'Timer running',
    statusTransition: 'Block complete — press Enter or Space to start next block',
    statusWaiting: 'Type first key to start timer',
    statusAutoPaused: 'Auto-paused (10s idle) — type to resume',
    statusManualPaused: 'Paused — press Resume or type to continue',
    statusFinishingWord: 'Time up — finish current word to advance',
    resume: 'Resume',
    pause: 'Pause',
    hintsOn: 'Hints On',
    hintsOff: 'Hints Off',
    skipBlock: 'Skip Block',
    exit: 'Exit',
    // Block Transition Overlay
    blockCompleteLine: (cur: number, total: number, label: string) =>
      `Block ${cur}/${total} complete · ${label}`,
    upNextLine: (day: number, next: number, total: number) =>
      `Day ${day}/14 · Up Next (Step ${next}/${total})`,
    nextBlockHeading: (label: string, dur: string) => `Next: ${label} (${dur})`,
    strictLockedTag: 'Strict Mode: Locked ON',
    keyboardHintsTag: (mode: HintMode) =>
      `Hints: ${mode === 'full' ? 'Full' : mode === 'compact' ? 'Compact' : 'Off (toggleable)'}`,
    timerFirstKeyTag: 'Timer starts on first keypress',
    startNextBlock: 'Start Next Block (Enter / Space)',
    exitSession: 'Exit Session',
    // Daily Session Summary
    dayCompletedLine: (day: number, done: number, total: number) =>
      `Day ${day}/14 Completed · ${done}/${total} blocks finished`,
    dailySummaryTitle: 'Daily Rehab Session Summary',
    standalonePractice: 'Standalone Practice',
    startNextDay: (day: number) => `Start Day ${day}/14`,
    replayDay14: 'Replay Day 14',
    activeTypingTime: 'Active Typing Time',
    excludesIdle: 'Excludes idle pauses',
    overallAccuracy: 'Overall Accuracy',
    targetMet: (pct: number) => `${pct}%+ Target Met`,
    belowTarget: (pct: number) => `Below ${pct}% Target`,
    errorsOutOfKeys: (err: number, total: number) => `${err} errors / ${total} keys`,
    sessionSpeed: 'Session Speed',
    strictEnforced: 'Strict Mode enforced',
    day1SnapshotTitle: 'Day 1 Baseline Snapshotted',
    day1SnapshotDesc:
      'Your top 5 slowest keys and bigrams from today are saved locally as your baseline for side-by-side progress comparisons on Day 7 and Day 14.',
    comparisonTitle: (day: number) => `Day ${day} vs. Day 1 Baseline Comparison`,
    comparisonSub:
      'Tracking latency improvements on your original Day 1 bottleneck keys and bigrams',
    day1SummaryMeta: (acc: string, med: number) => `Day 1: ${acc}% acc · ${med}ms median`,
    noBaselineNotice:
      'No Day 1 baseline snapshot found yet. Complete Day 1 to establish your reference bottlenecks.',
    runDay1Baseline: 'Run Day 1 Baseline',
    colDay1Bigram: 'Day 1 Bigram',
    colDay1Key: 'Day 1 Key',
    colDelta: 'Delta',
    noDay1Bigrams: 'No Day 1 bigram records available.',
    noDay1Keys: 'No Day 1 key records available.',
    fasterSuffix: 'ms faster',
    slowerSuffix: 'ms slower',
    top5BigramsSession: 'Top 5 Slowest Bigrams (Session)',
    top5KeysSession: 'Top 5 Slowest Keys (Session)',
    notEnoughBigrams: 'Not enough keystrokes recorded to measure bigram transitions.',
    notEnoughKeys: 'Not enough keystrokes recorded to measure per-key bottlenecks.',
    colFinger: 'Finger',
    // Heatmap View
    cumulativeHeatmapTitle: 'Cumulative Keyboard Heatmap',
    heatmapStatsLine: (rounds: number, attempts: string) =>
      `${rounds} ${rounds === 1 ? 'round' : 'rounds'} · ${attempts} keystrokes stored locally`,
    heatmapEmptyLine:
      'Complete a practice round to populate per-key latency and error telemetry.',
    resetStats: 'Reset Stats',
    clearLocalConfirm: 'Clear all local data?',
    confirmReset: 'Confirm Reset',
    cancel: 'Cancel',
    keyInspectorHeading: (key: string) => `Key ‘${key}’`,
    homeAnchorLabel: 'Home anchor',
    avgLatency: 'Avg Latency',
    samples: 'Samples',
    errShort: 'err',
    practiceToCollect: 'Practice to Collect Data',
    includesDiacritic: (ch: string, attempts: number, avgMs: number, errors: number) =>
      `Includes Polish ‘${ch}’: ${attempts} samples · ${avgMs > 0 ? `${avgMs}ms avg` : '—'} · ${errors} err`,
    slowestTransitionsFor: (key: string) => `Slowest transitions involving ‘${key}’`,
    noTransitionsForKey: 'No transitions recorded for this key yet.',
    fingerBalanceTitle: '10-Finger Balance Breakdown',
    rehabFocusLegend: 'Rehab focus: Left Pinky, Right Middle, Right Ring, Right Pinky',
    colRole: 'Role',
    colSamples: 'Samples',
    colAvgLatency: 'Avg Latency',
    roleRehab: 'Rehab target',
    roleAnchor: 'Anchor / support',
    // History View
    sessionHistoryTitle: 'Session History',
    sessionHistorySub: 'Recent completed drills tracked in local storage, ordered newest first.',
    sessionCount: (n: number) => `${n} ${n === 1 ? 'session' : 'sessions'}`,
    noDrillsYet: 'No completed drills yet',
    noDrillsDesc:
      'Finish a targeted rehabilitation round to log your accuracy, median keystroke latency, and bigram bottlenecks.',
    startFirstDrill: 'Start First Drill',
    colMode: 'Mode',
    colMedianMs: 'Median ms',
    colNetWpm: 'Net WPM',
    colTopBottleneck: 'Top Bottleneck',
    colCompleted: 'Completed',
    wordsShort: 'w',
  },
  pl: {
    primaryNavAria: 'Nawigacja główna',
    languageToggleAria: 'Język interfejsu',
    selectDayAria: (day: number) => `Wybierz dzień planu, aktualnie Dzień ${day} z 14`,
    dayRatio: (day: number) => `Dzień ${day}/14`,
    dailyRehabActiveDesktop: (day: number) => `Plan dnia aktywny (Dzień ${day}/14)`,
    dailyRehabActiveMobile: (day: number) => `Dzień ${day} aktywny`,
    startDailyRehabDesktop: (day: number) => `Rozpocznij plan dnia (Dzień ${day}/14)`,
    startDailyRehabMobile: 'Plan dnia',
    planTitle: '14-dniowy plan rehabilitacji',
    planSubtitle: (done: number) => `Ukończono ${done}/14 dni · Możesz powtórzyć dowolny dzień`,
    chooseDayAria: 'Wybierz dzień',
    dayLabel: (day: number) => `Dzień ${day}`,
    dayCompletedSuffix: ', ukończony',
    strictLockedLine: 'Tryb ścisły WŁ. · Podpowiedzi klawiatury',
    onLabel: 'WŁ.',
    offLabel: 'WYŁ.',
    capturesBaseline: ' · Zapisuje bazę z Dnia 1',
    comparesBaseline: ' · Porównanie z Dniem 1',
    replayDay: (day: number) => `Powtórz Dzień ${day}`,
    startDay: (day: number) => `Rozpocznij Dzień ${day}`,
    drillConfigAria: 'Konfiguracja ćwiczenia',
    drillModeAria: 'Tryb ćwiczenia rehabilitacyjnego',
    drillLengthAria: 'Liczba słów',
    strictPrefix: 'Tryb ścisły',
    strictOn: 'Wł.',
    strictOff: 'Wył.',
    hideGuide: 'Ukryj przewodnik',
    showGuide: 'Pokaż przewodnik',
    hintsGroupAria: 'Tryb podpowiedzi',
    hintsPrefix: 'Podpowiedzi',
    inlineHudAria: 'Podręczny przewodnik palców',
    thumbSpaceLabel: 'Kciuki (Spacja)',
    polishDiacriticsLabel: 'Polskie znaki (ą, ć, ł...)',
    accuracy: 'Dokładność',
    median: 'Mediana',
    wpm: 'WPM',
    chars: 'Znaki',
    restart: 'Od nowa',
    restartAria: 'Zacznij ćwiczenie od nowa',
    wrongKeyPrefix: 'Zły klawisz',
    pressWith: 'naciśnij',
    withFinger: 'palcem:',
    useCombo: 'użyj',
    beginTypingHint1: 'Zacznij pisać, aby uruchomić rundę. Kotwice rzędu bazowego: lewy wskazujący na',
    beginTypingHint2: ', prawy wskazujący na',
    steadyCadenceHint: 'Utrzymaj równy rytm — płynne przejścia są ważniejsze niż szybkie zrywy.',
    tabEscHint: 'Tab / Esc — od nowa',
    rehabFocusFinger: '· Palec priorytetowy',
    heatmapClickHint: 'Kliknij dowolny klawisz, aby sprawdzić opóźnienia i wąskie gardła bigramów',
    heatmapOverviewHint: 'Przegląd opóźnień i celności klawiszy',
    spaceKeyLabel: 'SPACJA',
    blindPhaseNotice: (day: number) =>
      `Faza pamięci mięśniowej — podpowiedzi klawiatury są domyślnie wyłączone w Dniu ${day}.`,
    peekHints: 'Podgląd podpowiedzi',
    muscleMemoryNotice: 'Tryb pamięci mięśniowej — klawiatura ekranowa i przewodnik palców są ukryte.',
    restoreGuide: 'Pokaż przewodnik',
    // Round Results
    roundDiagnostics: 'Diagnostyka rundy',
    tokensLabel: 'słów',
    strictModeTag: 'Tryb ścisły',
    freeModeTag: 'Tryb swobodny',
    repeatSame: 'Powtórz ten sam (Tab)',
    drillWeakest: 'Ćwicz najsłabsze klawisze',
    nextDrill: 'Następny zestaw (Enter)',
    mistakesWord: (n: number) => (n === 1 ? 'błąd' : n >= 2 && n <= 4 ? 'błędy' : 'błędów'),
    keysWord: 'znaków',
    medianLatency: 'Mediana czasu',
    rhythmSpread: (sd: number) => `Rozrzut rytmu ±${sd}ms`,
    netSpeed: 'Prędkość netto',
    rawSpeed: (raw: number, sec: string) => `Surowe ${raw} WPM · ${sec}s`,
    rehabFingerAcc: 'Celność słabych palców',
    rehabFingerSub: 'L-Mały oraz P-Środ/Serd/Mały',
    top5Bigrams: 'Top 5 najwolniejszych bigramów',
    suspectedHopsBadge: (n: number) =>
      n > 0
        ? `${n} ${n === 1 ? 'podejrzenie przeskoku' : n <= 4 ? 'podejrzenia przeskoku' : 'podejrzeń przeskoku'}`
        : 'Brak przeskoków palców',
    noBigramsMsg: 'Zbyt mało kolejnych przejść między klawiszami w tej rundzie.',
    colTransition: 'Przejście',
    colFingerRoll: 'Palce',
    colAvg: 'Śr.',
    colSignal: 'Sygnał',
    hopTip: (from: string, to: string) =>
      `Wykryto opóźnienie w obrębie jednej ręki na przejściu ${from} → ${to}. Trzymaj palec wskazujący na kotwicy i pozwól zewnętrznym palcom pracować niezależnie.`,
    top5Keys: 'Top 5 najwolniejszych klawiszy',
    sortedByAvg: 'Posortowane wg śr. czasu',
    noKeysMsg: 'Brak zarejestrowanych danych dla klawiszy.',
    colKey: 'Klawisz',
    colAssignedFinger: 'Przypisany palec',
    colErrors: 'Błędy',
    colStatus: 'Status',
    keyboardHeatmap: 'Mapa ciepła klawiatury',
    thisRound: 'Ta runda',
    allTime: 'Łącznie',
    // Daily HUD
    dailyHudAria: 'Postęp dziennej sesji rehabilitacyjnej',
    overallProgressAria: 'Całkowity postęp dziennej sesji',
    stepLabel: (cur: number, total: number) => `Blok ${cur}/${total}`,
    strictShortOn: 'Ścisły WŁ.',
    statusRunning: 'Odliczanie aktywne',
    statusTransition: 'Blok ukończony — naciśnij Enter lub Spację, aby rozpocząć kolejny',
    statusWaiting: 'Naciśnij pierwszy klawisz, aby uruchomić zegar',
    statusAutoPaused: 'Auto-pauza (10s bezczynności) — pisz, aby wznowić',
    statusManualPaused: 'Wstrzymano — kliknij Wznów lub pisz dalej',
    statusFinishingWord: 'Czas minął — dokończ bieżące słowo, aby przejść dalej',
    resume: 'Wznów',
    pause: 'Pauza',
    hintsOn: 'Podpowiedzi WŁ.',
    hintsOff: 'Podpowiedzi WYŁ.',
    skipBlock: 'Pomiń blok',
    exit: 'Wyjdź',
    // Block Transition Overlay
    blockCompleteLine: (cur: number, total: number, label: string) =>
      `Blok ${cur}/${total} ukończony · ${label}`,
    upNextLine: (day: number, next: number, total: number) =>
      `Dzień ${day}/14 · Następny (Blok ${next}/${total})`,
    nextBlockHeading: (label: string, dur: string) => `Następny: ${label} (${dur})`,
    strictLockedTag: 'Tryb ścisły: Zablokowany WŁ.',
    keyboardHintsTag: (mode: HintMode) =>
      `Podpowiedzi: ${mode === 'full' ? 'Pełne' : mode === 'compact' ? 'Tylko palce' : 'Wyłączone (można włączyć)'}`,
    timerFirstKeyTag: 'Zegar startuje przy pierwszym naciśnięciu klawisza',
    startNextBlock: 'Rozpocznij następny blok (Enter / Spacja)',
    exitSession: 'Zakończ sesję',
    // Daily Session Summary
    dayCompletedLine: (day: number, done: number, total: number) =>
      `Ukończono Dzień ${day}/14 · ${done}/${total} bloków zaliczonych`,
    dailySummaryTitle: 'Podsumowanie sesji dziennej',
    standalonePractice: 'Tryb dowolny',
    startNextDay: (day: number) => `Rozpocznij Dzień ${day}/14`,
    replayDay14: 'Powtórz Dzień 14',
    activeTypingTime: 'Aktywny czas pisania',
    excludesIdle: 'Bez przerw bezczynności',
    overallAccuracy: 'Ogólna dokładność',
    targetMet: (pct: number) => `Cel ${pct}%+ osiągnięty`,
    belowTarget: (pct: number) => `Poniżej celu ${pct}%`,
    errorsOutOfKeys: (err: number, total: number) => `${err} błędów / ${total} znaków`,
    sessionSpeed: 'Prędkość sesji',
    strictEnforced: 'Wymuszony tryb ścisły',
    day1SnapshotTitle: 'Zapisano punkt odniesienia z Dnia 1',
    day1SnapshotDesc:
      'Twoje 5 najwolniejszych klawiszy i bigramów z dzisiaj zostało zapisanych lokalnie do porównania postępów w Dniu 7 i Dniu 14.',
    comparisonTitle: (day: number) => `Porównanie: Dzień ${day} vs Dzień 1`,
    comparisonSub: 'Postęp czasu reakcji na Twoich początkowych wąskich gardłach z Dnia 1',
    day1SummaryMeta: (acc: string, med: number) => `Dzień 1: ${acc}% celności · mediana ${med}ms`,
    noBaselineNotice:
      'Brak zapisanej bazy z Dnia 1. Ukończ Dzień 1, aby zapisać punkt odniesienia.',
    runDay1Baseline: 'Uruchom Dzień 1',
    colDay1Bigram: 'Bigram (Dzień 1)',
    colDay1Key: 'Klawisz (Dzień 1)',
    colDelta: 'Zmiana',
    noDay1Bigrams: 'Brak danych bigramów z Dnia 1.',
    noDay1Keys: 'Brak danych klawiszy z Dnia 1.',
    fasterSuffix: 'ms szybciej',
    slowerSuffix: 'ms wolniej',
    top5BigramsSession: 'Top 5 najwolniejszych bigramów (Sesja)',
    top5KeysSession: 'Top 5 najwolniejszych klawiszy (Sesja)',
    notEnoughBigrams: 'Zbyt mało naciśnięć, aby zmierzyć przejścia między klawiszami.',
    notEnoughKeys: 'Zbyt mało naciśnięć, aby zmierzyć czasy dla klawiszy.',
    colFinger: 'Palec',
    // Heatmap View
    cumulativeHeatmapTitle: 'Łączna mapa ciepła klawiatury',
    heatmapStatsLine: (rounds: number, attempts: string) =>
      `${rounds} ${rounds === 1 ? 'runda' : rounds >= 2 && rounds <= 4 ? 'rundy' : 'rund'} · ${attempts} znaków zapisanych lokalnie`,
    heatmapEmptyLine:
      'Ukończ pierwszą rundę, aby zapełnić mapę opóźnień i błędów poszczególnych klawiszy.',
    resetStats: 'Wyczyść dane',
    clearLocalConfirm: 'Usunąć wszystkie dane lokalne?',
    confirmReset: 'Potwierdź usunięcie',
    cancel: 'Anuluj',
    keyInspectorHeading: (key: string) => `Klawisz ‘${key}’`,
    homeAnchorLabel: 'Kotwica bazowa',
    avgLatency: 'Śr. opóźnienie',
    samples: 'Próby',
    errShort: 'bł.',
    practiceToCollect: 'Ćwicz, aby zebrać dane',
    includesDiacritic: (ch: string, attempts: number, avgMs: number, errors: number) =>
      `Zawiera polski znak ‘${ch}’: ${attempts} prób · ${avgMs > 0 ? `śr. ${avgMs}ms` : '—'} · ${errors} bł.`,
    slowestTransitionsFor: (key: string) => `Najwolniejsze przejścia z klawiszem ‘${key}’`,
    noTransitionsForKey: 'Brak zarejestrowanych przejść dla tego klawisza.',
    fingerBalanceTitle: 'Balans 10 palców',
    rehabFocusLegend: 'Priorytet: Lewy mały, Prawy środkowy, Prawy serdeczny, Prawy mały',
    colRole: 'Rola',
    colSamples: 'Próby',
    colAvgLatency: 'Śr. opóźnienie',
    roleRehab: 'Cel rehabilitacji',
    roleAnchor: 'Kotwica / wsparcie',
    // History View
    sessionHistoryTitle: 'Historia sesji',
    sessionHistorySub: 'Ostatnie ukończone ćwiczenia zapisane lokalnie (od najnowszych).',
    sessionCount: (n: number) => `${n} ${n === 1 ? 'sesja' : n >= 2 && n <= 4 ? 'sesje' : 'sesji'}`,
    noDrillsYet: 'Brak ukończonych ćwiczeń',
    noDrillsDesc:
      'Ukończ rundę ćwiczeń, aby zapisać dokładność, medianę czasu reakcji oraz najwolniejsze przejścia między klawiszami.',
    startFirstDrill: 'Rozpocznij pierwsze ćwiczenie',
    colMode: 'Tryb',
    colMedianMs: 'Mediana ms',
    colNetWpm: 'WPM netto',
    colTopBottleneck: 'Główne wąskie gardło',
    colCompleted: 'Ukończono',
    wordsShort: 'sł.',
  },
} as const;
