import type {
  DailyRehabProgress,
  PersistentStats,
  UserSettings,
} from '../types/typing';

const STATS_KEY = 'homerow_stats_v1';
const SETTINGS_KEY = 'homerow_settings_v1';
const DAILY_REHAB_KEY = 'homerow_daily_rehab_v1';

export function createEmptyStats(): PersistentStats {
  return {
    version: 1,
    keyStats: {},
    bigramStats: {},
    history: [],
  };
}

export function createEmptyDailyProgress(): DailyRehabProgress {
  return {
    version: 1,
    selectedDay: 1,
    completedDays: {},
    day1Baseline: null,
  };
}

export const DEFAULT_SETTINGS: UserSettings = {
  mode: 'left-reanchor',
  wordCount: 25,
  strictMode: true,
  hintMode: 'full',
  language: 'en',
  polishDiacritics: false,
};

export function parseStoredHintMode(
  rawHintMode: unknown,
  legacyShowKeyboard: unknown
): UserSettings['hintMode'] {
  if (rawHintMode === 'full' || rawHintMode === 'compact' || rawHintMode === 'off') {
    return rawHintMode;
  }
  if (typeof legacyShowKeyboard === 'boolean') {
    return legacyShowKeyboard ? 'full' : 'off';
  }
  return DEFAULT_SETTINGS.hintMode;
}

export function loadPersistentStats(): PersistentStats {
  try {
    const raw = window.localStorage.getItem(STATS_KEY);
    if (!raw) return createEmptyStats();
    const parsed = JSON.parse(raw) as Partial<PersistentStats>;
    if (parsed.version !== 1) return createEmptyStats();
    return {
      version: 1,
      keyStats: parsed.keyStats && typeof parsed.keyStats === 'object' ? parsed.keyStats : {},
      bigramStats:
        parsed.bigramStats && typeof parsed.bigramStats === 'object'
          ? parsed.bigramStats
          : {},
      history: Array.isArray(parsed.history) ? parsed.history : [],
    };
  } catch {
    return createEmptyStats();
  }
}

export function savePersistentStats(stats: PersistentStats): void {
  try {
    window.localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearPersistentStats(): PersistentStats {
  const empty = createEmptyStats();
  try {
    window.localStorage.removeItem(STATS_KEY);
  } catch {
    // Ignore storage errors
  }
  return empty;
}

export function loadDailyRehabProgress(): DailyRehabProgress {
  try {
    const raw = window.localStorage.getItem(DAILY_REHAB_KEY);
    if (!raw) return createEmptyDailyProgress();
    const parsed = JSON.parse(raw) as Partial<DailyRehabProgress>;
    if (parsed.version !== 1) return createEmptyDailyProgress();
    const day =
      typeof parsed.selectedDay === 'number' &&
      parsed.selectedDay >= 1 &&
      parsed.selectedDay <= 14
        ? Math.floor(parsed.selectedDay)
        : 1;
    return {
      version: 1,
      selectedDay: day,
      completedDays:
        parsed.completedDays && typeof parsed.completedDays === 'object'
          ? parsed.completedDays
          : {},
      day1Baseline: parsed.day1Baseline ?? null,
    };
  } catch {
    return createEmptyDailyProgress();
  }
}

export function saveDailyRehabProgress(progress: DailyRehabProgress): void {
  try {
    window.localStorage.setItem(DAILY_REHAB_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearDailyRehabProgress(): DailyRehabProgress {
  const empty = createEmptyDailyProgress();
  try {
    window.localStorage.removeItem(DAILY_REHAB_KEY);
  } catch {
    // Ignore storage errors
  }
  return empty;
}

export function loadUserSettings(): UserSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserSettings> & { showKeyboard?: boolean };
    const validModes = [
      'left-reanchor',
      'right-anti-index',
      'balanced-rehab',
      'adaptive-weakness',
    ];
    const validCounts = [15, 25, 40];
    return {
      mode:
        parsed.mode && validModes.includes(parsed.mode)
          ? parsed.mode
          : DEFAULT_SETTINGS.mode,
      wordCount:
        parsed.wordCount && validCounts.includes(parsed.wordCount)
          ? parsed.wordCount
          : DEFAULT_SETTINGS.wordCount,
      strictMode:
        typeof parsed.strictMode === 'boolean'
          ? parsed.strictMode
          : DEFAULT_SETTINGS.strictMode,
      hintMode: parseStoredHintMode(parsed.hintMode, parsed.showKeyboard),
      language:
        parsed.language === 'pl' || parsed.language === 'en'
          ? parsed.language
          : DEFAULT_SETTINGS.language,
      polishDiacritics:
        typeof parsed.polishDiacritics === 'boolean'
          ? parsed.polishDiacritics
          : DEFAULT_SETTINGS.polishDiacritics,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveUserSettings(settings: UserSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

