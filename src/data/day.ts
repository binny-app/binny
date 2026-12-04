import type { Schedule } from '../types';
import type { ReminderOverride, ReminderTime } from '../store/useSettings';

/** One row in a day's timeline. */
export interface DayItem {
  key: string;
  kind: 'putout' | 'pickup' | 'headsup';
  schedule: Schedule;
  /** The pickup this row belongs to (ISO date). */
  pickup: string;
  /** Minutes after midnight, for ordering; null = no set time. */
  minutes: number | null;
  /** Right-hand text, e.g. "9:00 PM", "Tonight", "No reminder". */
  right: string;
  /** Already past (greyed like Joi's completed items). */
  done: boolean;
}

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function shift(day: string, n: number) {
  const [y, m, d] = day.split('-').map(Number);
  return iso(new Date(y, m - 1, d + n));
}
function clock(h: number, m: number) {
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
}

/**
 * What to do on `day`: put bins out (night before or morning of, at the
 * reminder time), pickups, and early heads-up reminders.
 */
export function buildDay(opts: {
  day: string;
  today: string;
  nowMinutes: number;
  schedules: Schedule[];
  reminder: ReminderTime;
  remindersOn: boolean;
  overrides: Record<string, ReminderOverride>;
}): DayItem[] {
  const { day, today, nowMinutes, schedules, reminder, remindersOn, overrides } = opts;
  const items: DayItem[] = [];
  const isPast = (m: number | null) => day < today || (day === today && m !== null && m <= nowMinutes);

  for (const s of schedules) {
    const dates = new Set(s.dates);
    for (let k = 0; k <= 8; k++) {
      const pickup = shift(day, k);
      if (!dates.has(pickup)) continue;
      const o = overrides[`${s.id}|${pickup}`];
      const eff = o === 'off' ? null : o ?? reminder;
      const timed = remindersOn && eff !== null;

      // Put the bin out: morning of if that's the reminder, otherwise the night before.
      const putOutOffset = eff?.dayOffset === 0 ? 0 : -1;
      if (shift(pickup, putOutOffset) === day) {
        const exact = timed && (eff!.dayOffset === 0 || eff!.dayOffset === -1);
        const minutes = exact ? eff!.hour * 60 + eff!.minute : putOutOffset === 0 ? 6 * 60 : 20 * 60;
        const right = exact ? clock(eff!.hour, eff!.minute) : putOutOffset === 0 ? 'Morning' : 'Tonight';
        items.push({
          key: `put-${s.id}-${pickup}`, kind: 'putout', schedule: s, pickup, minutes,
          right: o === 'off' && remindersOn ? `${right} · no reminder` : right,
          done: isPast(exact ? minutes : null),
        });
      }

      // The pickup itself.
      if (pickup === day) {
        items.push({ key: `pick-${s.id}-${pickup}`, kind: 'pickup', schedule: s, pickup, minutes: 7 * 60, right: day === today ? 'Today' : '', done: day < today });
      }

      // An early heads-up (2+ days before) set for this one pickup.
      if (timed && eff!.dayOffset <= -2 && shift(pickup, eff!.dayOffset) === day) {
        const minutes = eff!.hour * 60 + eff!.minute;
        items.push({ key: `head-${s.id}-${pickup}`, kind: 'headsup', schedule: s, pickup, minutes, right: clock(eff!.hour, eff!.minute), done: isPast(minutes) });
      }
    }
  }
  return items.sort((a, b) => (a.minutes ?? 0) - (b.minutes ?? 0));
}
