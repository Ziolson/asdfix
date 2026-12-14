import type { DrillMode, RehabBlockDef, RehabDayPlan } from '../types/typing';

const MODE_POSTURE_REMINDERS: Record<DrillMode, string> = {
  'left-reanchor':
    'Keep left index anchored on F and activate your left pinky cleanly for A, Q, and Z — resist drifting to WASD.',
  'right-anti-index':
    'Keep right index anchored on J and roll outward across K, L, and ; with middle, ring, and pinky fingers.',
  'balanced-rehab':
    'Maintain relaxed wrists and an even 10-finger rhythm — aim for 96%+ accuracy over raw speed.',
  'adaptive-weakness':
    'Slow down slightly on your weakest keys and commit each key to its assigned home-row finger.',
};

function makeBlock(
  day: number,
  step: number,
  mode: DrillMode,
  minutes: number,
  customLabel?: string
): RehabBlockDef {
  const defaultLabels: Record<DrillMode, string> = {
    'left-reanchor': 'Left Re-anchor',
    'right-anti-index': 'Right Anti-Index',
    'balanced-rehab': 'Balanced Rehab',
    'adaptive-weakness': 'Adaptive Weakness',
  };

  return {
    id: `day-${day}-step-${step}`,
    mode,
    label: customLabel ?? defaultLabels[mode],
    durationSec: Math.round(minutes * 60),
    postureReminder: MODE_POSTURE_REMINDERS[mode],
  };
}

function buildSchedule(): RehabDayPlan[] {
  const plans: RehabDayPlan[] = [];

  for (let day = 1; day <= 14; day++) {
    if (day <= 2) {
      plans.push({
        day,
        hintsDefaultOn: true,
        phaseLabel: 'Foundation · Guided',
        blocks: [
          makeBlock(day, 1, 'balanced-rehab', 2, 'Balanced Rehab (Baseline)'),
          makeBlock(day, 2, 'left-reanchor', 5),
          makeBlock(day, 3, 'right-anti-index', 5),
        ],
      });
    } else if (day <= 5) {
      plans.push({
        day,
        hintsDefaultOn: true,
        phaseLabel: 'Isolation · Guided',
        blocks: [
          makeBlock(day, 1, 'left-reanchor', 3),
          makeBlock(day, 2, 'right-anti-index', 7),
          makeBlock(day, 3, 'balanced-rehab', 5),
        ],
      });
    } else if (day <= 7) {
      plans.push({
        day,
        hintsDefaultOn: true,
        phaseLabel: 'Targeted Repair · Guided',
        blocks: [
          makeBlock(day, 1, 'right-anti-index', 3),
          makeBlock(day, 2, 'adaptive-weakness', 7),
          makeBlock(day, 3, 'balanced-rehab', 5),
        ],
      });
    } else if (day <= 10) {
      plans.push({
        day,
        hintsDefaultOn: false,
        phaseLabel: 'Blind Muscle Memory',
        blocks: [
          makeBlock(day, 1, 'left-reanchor', 2),
          makeBlock(day, 2, 'right-anti-index', 6),
          makeBlock(day, 3, 'adaptive-weakness', 7),
        ],
      });
    } else if (day <= 12) {
      plans.push({
        day,
        hintsDefaultOn: false,
        phaseLabel: 'Endurance · Blind',
        blocks: [
          makeBlock(day, 1, 'right-anti-index', 4),
          makeBlock(day, 2, 'balanced-rehab', 6),
          makeBlock(day, 3, 'adaptive-weakness', 5),
        ],
      });
    } else {
      plans.push({
        day,
        hintsDefaultOn: false,
        phaseLabel: 'Consolidation · Blind',
        blocks: [
          makeBlock(day, 1, 'left-reanchor', 1.5),
          makeBlock(day, 2, 'right-anti-index', 1.5),
          makeBlock(day, 3, 'balanced-rehab', 7),
          makeBlock(day, 4, 'adaptive-weakness', 5),
        ],
      });
    }
  }

  return plans;
}

export const REHAB_SCHEDULE: RehabDayPlan[] = buildSchedule();

export function getDayPlan(day: number): RehabDayPlan {
  const clamped = Math.max(1, Math.min(14, Math.floor(day)));
  return REHAB_SCHEDULE[clamped - 1];
}

export function getTotalDayDurationSec(plan: RehabDayPlan): number {
  return plan.blocks.reduce((sum, b) => sum + b.durationSec, 0);
}

export function formatMinutesLabel(durationSec: number): string {
  const mins = durationSec / 60;
  return Number.isInteger(mins) ? `${mins} min` : `${mins.toFixed(1)} min`;
}

export function formatCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatActiveDuration(activeMs: number): string {
  const totalSec = Math.max(0, Math.round(activeMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}
