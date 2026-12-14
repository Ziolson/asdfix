import { isPolishDiacritic } from '../data/keyboardMap';
import type { KeystrokeRecord } from '../types/typing';

/**
 * Standalone modifier / composition keys that must NEVER count as typing errors
 * in Strict Mode (supports Windows AltGr and macOS Option chords cleanly).
 */
export const IGNORED_MODIFIER_KEYS = new Set([
  'Alt',
  'AltGraph',
  'Control',
  'Shift',
  'Meta',
  'Dead',
  'CapsLock',
  'Compose',
  'Process',
  'OS',
]);

export interface KeyboardEventLike {
  key: string;
  ctrlKey: boolean;
  altKey: boolean;
  metaKey: boolean;
  getModifierState?: (keyArg: string) => boolean;
}

/**
 * Extracts a valid typing character (or 'Backspace') from a browser KeyboardEvent,
 * supporting both Windows AltGr (ctrlKey + altKey / AltGraph) and macOS Option (altKey)
 * Polish Programmers diacritic chords while ignoring standalone modifiers and OS shortcuts.
 */
export function extractTypingKeyFromEvent(event: KeyboardEventLike): string | null {
  if (IGNORED_MODIFIER_KEYS.has(event.key)) {
    return null;
  }

  // Never intercept Cmd shortcuts (macOS)
  if (event.metaKey) {
    return null;
  }

  if (event.key === 'Backspace') {
    if (event.ctrlKey || event.altKey) return null;
    return 'Backspace';
  }

  if (event.key.length !== 1) {
    return null;
  }

  const isAltGraph =
    Boolean(event.getModifierState?.('AltGraph')) ||
    (event.ctrlKey && event.altKey);

  // Plain Ctrl+<key> (without AltGr) is a browser/OS shortcut (Ctrl+C, Ctrl+R, etc.)
  if (event.ctrlKey && !event.altKey) {
    return null;
  }

  // Windows AltGr or macOS Option chord: accept if it yields a Polish diacritic or
  // non-ASCII printable character (or any AltGraph printable output)
  if (event.altKey) {
    const isNonAscii = event.key.charCodeAt(0) > 127;
    if (isAltGraph || isPolishDiacritic(event.key) || isNonAscii) {
      return event.key;
    }
    return null;
  }

  return event.key;
}

export interface TypingSessionState {
  prompt: string;
  cursor: number;
  status: 'idle' | 'active' | 'finished';
  startedAt: number | null;
  lastAcceptedAt: number | null;
  finishedAt: number | null;
  /** Non-strict mode tracks typed characters per index; strict mode only advances on match. */
  typedChars: string[];
  /** Currently wrong key pressed while blocked in Strict Mode (cleared once correct key is pressed). */
  blockedWrongKey: string | null;
  /** Number of errors occurred at the current cursor index in Strict Mode. */
  blockedErrorCount: number;
  /** Complete keystroke log for latency & error telemetry. */
  records: KeystrokeRecord[];
}

export function createInitialSession(prompt: string): TypingSessionState {
  return {
    prompt,
    cursor: 0,
    status: 'idle',
    startedAt: null,
    lastAcceptedAt: null,
    finishedAt: null,
    typedChars: [],
    blockedWrongKey: null,
    blockedErrorCount: 0,
    records: [],
  };
}

export function processTypingInput(
  state: TypingSessionState,
  inputKey: string,
  strictMode: boolean,
  now: number
): TypingSessionState {
  if (state.status === 'finished' || state.prompt.length === 0) {
    return state;
  }

  // Never treat standalone modifiers or dead keys as errors
  if (IGNORED_MODIFIER_KEYS.has(inputKey)) {
    return state;
  }

  // Handle Backspace (only relevant when Strict Mode is off)
  if (inputKey === 'Backspace') {
    if (strictMode || state.cursor === 0) {
      return state;
    }
    const nextCursor = state.cursor - 1;
    return {
      ...state,
      cursor: nextCursor,
      typedChars: state.typedChars.slice(0, nextCursor),
      blockedWrongKey: null,
      blockedErrorCount: 0,
    };
  }

  // Ignore non-printable keys
  if (inputKey.length !== 1) {
    return state;
  }

  const expected = state.prompt[state.cursor];
  const isCorrect = inputKey === expected;
  const startedAt = state.startedAt ?? now;
  const latencyMs =
    state.lastAcceptedAt !== null ? Math.max(1, now - state.lastAcceptedAt) : 0;
  const prevKey = state.cursor > 0 ? state.prompt[state.cursor - 1] : null;
  const isFirstAttempt = state.blockedErrorCount === 0;

  const record: KeystrokeRecord = {
    expected,
    actual: inputKey,
    correct: isCorrect,
    timestamp: now,
    latencyMs,
    prevKey,
    isFirstAttempt,
  };

  if (strictMode && !isCorrect) {
    // Anti-cheating Strict Mode: do NOT advance cursor; highlight mistake until fixed.
    return {
      ...state,
      status: 'active',
      startedAt,
      blockedWrongKey: inputKey,
      blockedErrorCount: state.blockedErrorCount + 1,
      records: [...state.records, record],
    };
  }

  const nextCursor = state.cursor + 1;
  const nextTyped = [...state.typedChars];
  nextTyped[state.cursor] = inputKey;
  const isFinished = nextCursor >= state.prompt.length;

  return {
    ...state,
    cursor: nextCursor,
    status: isFinished ? 'finished' : 'active',
    startedAt,
    lastAcceptedAt: now,
    finishedAt: isFinished ? now : null,
    typedChars: nextTyped,
    blockedWrongKey: null,
    blockedErrorCount: 0,
    records: [...state.records, record],
  };
}
