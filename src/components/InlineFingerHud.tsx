import {
  FINGER_META,
  getFingerForKey,
  getPolishDiacriticInfo,
} from '../data/keyboardMap';
import {
  UI_TEXT,
  getFingerLabel,
  getRightThumbLabel,
} from '../i18n/translations';
import type { AppLanguage, FingerId } from '../types/typing';

export interface InlineHudActiveState {
  activeFinger: FingerId | null;
  highlightLeftThumb: boolean;
  highlightRightThumb: boolean;
  isPolishDiacriticChord: boolean;
}

/**
 * Pure helper computing which finger and thumb indicators should be active
 * for the next expected character (including Polish AltGr/Option chords).
 */
export function resolveInlineHudState(nextKey: string | null): InlineHudActiveState {
  if (!nextKey) {
    return {
      activeFinger: null,
      highlightLeftThumb: false,
      highlightRightThumb: false,
      isPolishDiacriticChord: false,
    };
  }

  const diacritic = getPolishDiacriticInfo(nextKey);
  if (diacritic) {
    return {
      activeFinger: diacritic.finger,
      highlightLeftThumb: false,
      highlightRightThumb: true,
      isPolishDiacriticChord: true,
    };
  }

  const finger = getFingerForKey(nextKey);
  if (finger === 'thumb') {
    return {
      activeFinger: 'thumb',
      highlightLeftThumb: true,
      highlightRightThumb: true,
      isPolishDiacriticChord: false,
    };
  }

  return {
    activeFinger: finger,
    highlightLeftThumb: false,
    highlightRightThumb: false,
    isPolishDiacriticChord: false,
  };
}

interface InlineFingerHudProps {
  nextKey: string | null;
  language: AppLanguage;
}

const LEFT_HAND_BARS: { id: FingerId; heightClass: string }[] = [
  { id: 'left-pinky', heightClass: 'h-4' },
  { id: 'left-ring', heightClass: 'h-5' },
  { id: 'left-middle', heightClass: 'h-6' },
  { id: 'left-index', heightClass: 'h-5' },
];

const RIGHT_HAND_BARS: { id: FingerId; heightClass: string }[] = [
  { id: 'right-index', heightClass: 'h-5' },
  { id: 'right-middle', heightClass: 'h-6' },
  { id: 'right-ring', heightClass: 'h-5' },
  { id: 'right-pinky', heightClass: 'h-4' },
];

const RIGHT_ALT_GOLD = '#E2B714';
const THUMB_SPACE_HEX = '#CBD5E1';

export function InlineFingerHud({ nextKey, language }: InlineFingerHudProps) {
  const t = UI_TEXT[language];
  const hud = resolveInlineHudState(nextKey);
  const activeMeta =
    hud.activeFinger && hud.activeFinger !== 'thumb'
      ? FINGER_META[hud.activeFinger]
      : null;

  const renderFingerBar = (id: FingerId, heightClass: string) => {
    const meta = FINGER_META[id];
    const isActive = hud.activeFinger === id;

    return (
      <span
        key={id}
        data-hud-finger={id}
        data-active={isActive ? 'true' : 'false'}
        aria-hidden="true"
        className={`block w-2.5 rounded-full border transition-all duration-100 ${heightClass}`}
        style={
          isActive
            ? {
                backgroundColor: meta.accentHex,
                borderColor: meta.accentHex,
                boxShadow: `0 0 10px ${meta.accentHex}66`,
              }
            : {
                backgroundColor: '#1B202A',
                borderColor: meta.borderTint,
              }
        }
      />
    );
  };

  return (
    <div
      role="status"
      aria-live="off"
      aria-label={t.inlineHudAria}
      data-testid="inline-finger-hud"
      data-active-finger={hud.activeFinger ?? ''}
      data-polish-chord={hud.isPolishDiacriticChord ? 'true' : 'false'}
      className="flex flex-col items-center justify-center py-0.5 select-none"
    >
      {/* Stationary 8-finger two-hand diagram + bottom thumb bars */}
      <div className="flex flex-col items-center gap-1.5">
        <div className="flex items-end justify-center">
          {/* Left Hand: L-Pinky, L-Ring, L-Mid, L-Index */}
          <div className="flex items-end gap-1.5">
            {LEFT_HAND_BARS.map((bar) => renderFingerBar(bar.id, bar.heightClass))}
          </div>

          {/* Center ergonomic gap */}
          <div className="w-5 sm:w-6" aria-hidden="true" />

          {/* Right Hand: R-Index, R-Mid, R-Ring, R-Pinky */}
          <div className="flex items-end gap-1.5">
            {RIGHT_HAND_BARS.map((bar) => renderFingerBar(bar.id, bar.heightClass))}
          </div>
        </div>

        {/* Subtle bottom thumb bar pair (Left/Space thumb + Right/Alt thumb) */}
        <div className="flex items-center justify-center gap-2.5">
          <span
            data-hud-thumb="left"
            data-active={hud.highlightLeftThumb ? 'true' : 'false'}
            aria-hidden="true"
            className="block h-1.5 w-10 rounded-full border transition-all duration-100"
            style={
              hud.highlightLeftThumb
                ? {
                    backgroundColor: THUMB_SPACE_HEX,
                    borderColor: THUMB_SPACE_HEX,
                    boxShadow: `0 0 8px ${THUMB_SPACE_HEX}55`,
                  }
                : {
                    backgroundColor: '#1B202A',
                    borderColor: 'rgba(148, 163, 184, 0.25)',
                  }
            }
          />
          <span
            data-hud-thumb="right"
            data-active={hud.highlightRightThumb ? 'true' : 'false'}
            aria-hidden="true"
            className="block h-1.5 w-10 rounded-full border transition-all duration-100"
            style={
              hud.isPolishDiacriticChord
                ? {
                    backgroundColor: RIGHT_ALT_GOLD,
                    borderColor: RIGHT_ALT_GOLD,
                    boxShadow: `0 0 10px ${RIGHT_ALT_GOLD}77`,
                  }
                : hud.highlightRightThumb
                ? {
                    backgroundColor: THUMB_SPACE_HEX,
                    borderColor: THUMB_SPACE_HEX,
                    boxShadow: `0 0 8px ${THUMB_SPACE_HEX}55`,
                  }
                : {
                    backgroundColor: '#1B202A',
                    borderColor: 'rgba(226, 183, 20, 0.22)',
                  }
            }
          />
        </div>
      </div>

      {/* Stationary, centered localized label right beneath the bars */}
      <div
        data-testid="inline-finger-label"
        className="mt-1.5 flex h-4 items-center justify-center gap-1.5 whitespace-nowrap text-xs font-medium tracking-wide"
      >
        {activeMeta && hud.activeFinger ? (
          <>
            <span style={{ color: activeMeta.textTint }}>
              {getFingerLabel(hud.activeFinger, language)}
            </span>
            {hud.isPolishDiacriticChord && (
              <>
                <span className="text-[#5A6374]" aria-hidden="true">
                  +
                </span>
                <span className="text-[#E2B714]">{getRightThumbLabel(language)}</span>
              </>
            )}
          </>
        ) : hud.activeFinger === 'thumb' ? (
          <span className="text-[#CBD5E1]">{t.thumbSpaceLabel}</span>
        ) : null}
      </div>
    </div>
  );
}
