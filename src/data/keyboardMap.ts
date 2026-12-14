import type { FingerId, FingerMeta, KeyDef } from '../types/typing';

export const FINGER_META: Record<FingerId, FingerMeta> = {
  'left-pinky': {
    id: 'left-pinky',
    label: 'Left Pinky',
    shortLabel: 'L-Pinky',
    hand: 'left',
    homeKey: 'a',
    accentHex: '#E06C75',
    bgTint: 'rgba(224, 108, 117, 0.14)',
    borderTint: 'rgba(224, 108, 117, 0.42)',
    textTint: '#F29DA3',
    isRehabFocus: true,
  },
  'left-ring': {
    id: 'left-ring',
    label: 'Left Ring',
    shortLabel: 'L-Ring',
    hand: 'left',
    homeKey: 's',
    accentHex: '#D19A66',
    bgTint: 'rgba(209, 154, 102, 0.13)',
    borderTint: 'rgba(209, 154, 102, 0.38)',
    textTint: '#E6BA8E',
    isRehabFocus: false,
  },
  'left-middle': {
    id: 'left-middle',
    label: 'Left Middle',
    shortLabel: 'L-Mid',
    hand: 'left',
    homeKey: 'd',
    accentHex: '#8FB573',
    bgTint: 'rgba(143, 181, 115, 0.13)',
    borderTint: 'rgba(143, 181, 115, 0.38)',
    textTint: '#B2D19A',
    isRehabFocus: false,
  },
  'left-index': {
    id: 'left-index',
    label: 'Left Index',
    shortLabel: 'L-Index',
    hand: 'left',
    homeKey: 'f',
    accentHex: '#56B6C2',
    bgTint: 'rgba(86, 182, 194, 0.13)',
    borderTint: 'rgba(86, 182, 194, 0.38)',
    textTint: '#84D2DC',
    isRehabFocus: false,
  },
  'right-index': {
    id: 'right-index',
    label: 'Right Index',
    shortLabel: 'R-Index',
    hand: 'right',
    homeKey: 'j',
    accentHex: '#61AFEF',
    bgTint: 'rgba(97, 175, 239, 0.13)',
    borderTint: 'rgba(97, 175, 239, 0.38)',
    textTint: '#92C9F7',
    isRehabFocus: false,
  },
  'right-middle': {
    id: 'right-middle',
    label: 'Right Middle',
    shortLabel: 'R-Mid',
    hand: 'right',
    homeKey: 'k',
    accentHex: '#8B9CF4',
    bgTint: 'rgba(139, 156, 244, 0.14)',
    borderTint: 'rgba(139, 156, 244, 0.42)',
    textTint: '#B1BDFA',
    isRehabFocus: true,
  },
  'right-ring': {
    id: 'right-ring',
    label: 'Right Ring',
    shortLabel: 'R-Ring',
    hand: 'right',
    homeKey: 'l',
    accentHex: '#C678DD',
    bgTint: 'rgba(198, 120, 221, 0.14)',
    borderTint: 'rgba(198, 120, 221, 0.42)',
    textTint: '#DEA2F0',
    isRehabFocus: true,
  },
  'right-pinky': {
    id: 'right-pinky',
    label: 'Right Pinky',
    shortLabel: 'R-Pinky',
    hand: 'right',
    homeKey: ';',
    accentHex: '#E5C07B',
    bgTint: 'rgba(229, 192, 123, 0.14)',
    borderTint: 'rgba(229, 192, 123, 0.42)',
    textTint: '#F2D6A2',
    isRehabFocus: true,
  },
  thumb: {
    id: 'thumb',
    label: 'Thumbs',
    shortLabel: 'Thumb',
    hand: 'both',
    homeKey: ' ',
    accentHex: '#8B95A7',
    bgTint: 'rgba(139, 149, 167, 0.12)',
    borderTint: 'rgba(139, 149, 167, 0.34)',
    textTint: '#B4BDCC',
    isRehabFocus: false,
  },
};

export const ORDERED_FINGERS: FingerId[] = [
  'left-pinky',
  'left-ring',
  'left-middle',
  'left-index',
  'right-index',
  'right-middle',
  'right-ring',
  'right-pinky',
];

export const KEYBOARD_ROWS: KeyDef[][] = [
  [
    { key: 'q', label: 'Q', finger: 'left-pinky', widthUnit: 1 },
    { key: 'w', label: 'W', finger: 'left-ring', widthUnit: 1 },
    { key: 'e', label: 'E', finger: 'left-middle', widthUnit: 1 },
    { key: 'r', label: 'R', finger: 'left-index', widthUnit: 1 },
    { key: 't', label: 'T', finger: 'left-index', widthUnit: 1 },
    { key: 'y', label: 'Y', finger: 'right-index', widthUnit: 1 },
    { key: 'u', label: 'U', finger: 'right-index', widthUnit: 1 },
    { key: 'i', label: 'I', finger: 'right-middle', widthUnit: 1 },
    { key: 'o', label: 'O', finger: 'right-ring', widthUnit: 1 },
    { key: 'p', label: 'P', finger: 'right-pinky', widthUnit: 1 },
  ],
  [
    { key: 'a', label: 'A', finger: 'left-pinky', widthUnit: 1, isHomeKey: true },
    { key: 's', label: 'S', finger: 'left-ring', widthUnit: 1, isHomeKey: true },
    { key: 'd', label: 'D', finger: 'left-middle', widthUnit: 1, isHomeKey: true },
    { key: 'f', label: 'F', finger: 'left-index', widthUnit: 1, isHomeKey: true, isHomingBump: true },
    { key: 'g', label: 'G', finger: 'left-index', widthUnit: 1 },
    { key: 'h', label: 'H', finger: 'right-index', widthUnit: 1 },
    { key: 'j', label: 'J', finger: 'right-index', widthUnit: 1, isHomeKey: true, isHomingBump: true },
    { key: 'k', label: 'K', finger: 'right-middle', widthUnit: 1, isHomeKey: true },
    { key: 'l', label: 'L', finger: 'right-ring', widthUnit: 1, isHomeKey: true },
    { key: ';', label: ';', finger: 'right-pinky', widthUnit: 1, isHomeKey: true },
    { key: "'", label: "'", finger: 'right-pinky', widthUnit: 1 },
  ],
  [
    { key: 'z', label: 'Z', finger: 'left-pinky', widthUnit: 1 },
    { key: 'x', label: 'X', finger: 'left-ring', widthUnit: 1 },
    { key: 'c', label: 'C', finger: 'left-middle', widthUnit: 1 },
    { key: 'v', label: 'V', finger: 'left-index', widthUnit: 1 },
    { key: 'b', label: 'B', finger: 'left-index', widthUnit: 1 },
    { key: 'n', label: 'N', finger: 'right-index', widthUnit: 1 },
    { key: 'm', label: 'M', finger: 'right-index', widthUnit: 1 },
    { key: ',', label: ',', finger: 'right-middle', widthUnit: 1 },
    { key: '.', label: '.', finger: 'right-ring', widthUnit: 1 },
    { key: '/', label: '/', finger: 'right-pinky', widthUnit: 1 },
  ],
  [
    { key: ' ', label: 'SPACE', finger: 'thumb', widthUnit: 5.2 },
    { key: 'AltGraph', label: 'Alt / Opt', finger: 'thumb', widthUnit: 1.5, isRightAlt: true },
  ],
];

export interface PolishDiacriticDef {
  char: string;
  baseKey: string;
  finger: FingerId;
  requiresRightAlt: true;
}

/**
 * Explicit Polish Programmers (Polski programisty) layout mapping:
 * Right Alt / Option (Right Thumb) + base key.
 */
export const POLISH_DIACRITICS: Record<string, PolishDiacriticDef> = {
  ą: { char: 'ą', baseKey: 'a', finger: 'left-pinky', requiresRightAlt: true },
  ć: { char: 'ć', baseKey: 'c', finger: 'left-middle', requiresRightAlt: true },
  ę: { char: 'ę', baseKey: 'e', finger: 'left-middle', requiresRightAlt: true },
  ł: { char: 'ł', baseKey: 'l', finger: 'right-ring', requiresRightAlt: true },
  ń: { char: 'ń', baseKey: 'n', finger: 'right-index', requiresRightAlt: true },
  ó: { char: 'ó', baseKey: 'o', finger: 'right-ring', requiresRightAlt: true },
  ś: { char: 'ś', baseKey: 's', finger: 'left-ring', requiresRightAlt: true },
  ź: { char: 'ź', baseKey: 'x', finger: 'left-ring', requiresRightAlt: true },
  ż: { char: 'ż', baseKey: 'z', finger: 'left-pinky', requiresRightAlt: true },
};

export const BASE_KEY_TO_POLISH_DIACRITIC: Record<string, string> = {};
for (const def of Object.values(POLISH_DIACRITICS)) {
  BASE_KEY_TO_POLISH_DIACRITIC[def.baseKey] = def.char;
}

export const KEY_TO_DEF: Record<string, KeyDef> = {};
for (const row of KEYBOARD_ROWS) {
  for (const def of row) {
    KEY_TO_DEF[def.key] = def;
  }
}

export function normalizeKey(char: string): string {
  return char.toLowerCase();
}

export function getPolishDiacriticInfo(char: string): PolishDiacriticDef | null {
  const norm = normalizeKey(char);
  return POLISH_DIACRITICS[norm] ?? null;
}

export function isPolishDiacritic(char: string): boolean {
  return getPolishDiacriticInfo(char) !== null;
}

export function getBaseKeyForChar(char: string): string {
  const norm = normalizeKey(char);
  return POLISH_DIACRITICS[norm]?.baseKey ?? norm;
}

export function getFingerForKey(char: string): FingerId {
  const norm = normalizeKey(char);
  const diacritic = POLISH_DIACRITICS[norm];
  if (diacritic) return diacritic.finger;
  return KEY_TO_DEF[norm]?.finger ?? 'thumb';
}

export function getDisplayKeyLabel(char: string, lang: 'en' | 'pl' = 'en'): string {
  if (char === ' ') return lang === 'pl' ? 'Spacja' : 'Space';
  if (char === 'AltGraph') return 'Alt / Opt';
  return char.toUpperCase();
}

export function isRightIndexKey(char: string): boolean {
  return getFingerForKey(char) === 'right-index';
}

export function isRightOuterKey(char: string): boolean {
  const finger = getFingerForKey(char);
  return finger === 'right-middle' || finger === 'right-ring' || finger === 'right-pinky';
}

export function isLeftPinkyKey(char: string): boolean {
  return getFingerForKey(char) === 'left-pinky';
}

export function isRehabFocusKey(char: string): boolean {
  const finger = getFingerForKey(char);
  return FINGER_META[finger].isRehabFocus;
}

export interface BigramClassification {
  signal: 'smooth' | 'cross-hand-hesitation' | 'same-finger-sfb' | 'suspected-finger-hop';
  signalLabel: string;
  suspectedHop: boolean;
  reason: string | null;
}

/**
 * Classifies a 2-key transition strictly by finger anatomy and relative speed:
 * - Cross-hand hesitation: opposite hands (e.g. L-Mid -> R-Ring) when slow
 * - Same-finger (SFB): both keys legitimately belong to the same finger (e.g. D -> E, W -> S) when slow
 * - Suspected finger-hop: ONLY same-hand, different-finger transitions exceeding
 *   the user's median same-hand roll latency by > 50%
 */
export function classifyBigramSignal(
  from: string,
  to: string,
  avgLatencyMs: number,
  medianSameHandRollMs: number
): BigramClassification {
  const a = normalizeKey(from);
  const b = normalizeKey(to);
  if (a === ' ' || b === ' ' || avgLatencyMs <= 0) {
    return {
      signal: 'smooth',
      signalLabel: 'Smooth roll',
      suspectedHop: false,
      reason: null,
    };
  }

  const fromFinger = getFingerForKey(a);
  const toFinger = getFingerForKey(b);
  const fromHand = FINGER_META[fromFinger].hand;
  const toHand = FINGER_META[toFinger].hand;
  const baselineMs = Math.max(60, medianSameHandRollMs);

  // 1. Opposite hands -> Cross-hand hesitation (never a finger-hop)
  if (fromHand !== toHand) {
    if (avgLatencyMs > baselineMs * 1.25) {
      return {
        signal: 'cross-hand-hesitation',
        signalLabel: 'Cross-hand hesitation',
        suspectedHop: false,
        reason: 'Slow opposite-hand coordination pause',
      };
    }
    return {
      signal: 'smooth',
      signalLabel: 'Smooth roll',
      suspectedHop: false,
      reason: null,
    };
  }

  // 2. Same finger (e.g. D -> E, W -> S, L -> O) -> Same-finger (SFB), never a finger-hop
  if (fromFinger === toFinger) {
    if (a !== b && avgLatencyMs > baselineMs * 1.15) {
      return {
        signal: 'same-finger-sfb',
        signalLabel: 'Same-finger (SFB)',
        suspectedHop: false,
        reason: 'Both keys share one finger (natural same-finger reach)',
      };
    }
    return {
      signal: 'smooth',
      signalLabel: 'Smooth roll',
      suspectedHop: false,
      reason: null,
    };
  }

  // 3. Same hand AND different fingers -> Suspected finger-hop ONLY if >50% slower than median same-hand roll
  if (avgLatencyMs > baselineMs * 1.5) {
    const isRightIndexToOuter =
      (isRightIndexKey(a) && isRightOuterKey(b)) ||
      (isRightOuterKey(a) && isRightIndexKey(b));

    const isLeftPinkyInvolved = isLeftPinkyKey(a) || isLeftPinkyKey(b);

    let reason = 'Same-hand roll >50% slower than your median roll';
    if (isRightIndexToOuter) {
      reason = 'Likely right-index hop across outer keys';
    } else if (isLeftPinkyInvolved) {
      reason = 'Left pinky hesitation / WASD drift';
    } else if (isRightOuterKey(a) && isRightOuterKey(b)) {
      reason = 'Right outer-finger roll hesitation';
    }

    return {
      signal: 'suspected-finger-hop',
      signalLabel: 'Suspected finger-hop',
      suspectedHop: true,
      reason,
    };
  }

  return {
    signal: 'smooth',
    signalLabel: 'Smooth roll',
    suspectedHop: false,
    reason: null,
  };
}
