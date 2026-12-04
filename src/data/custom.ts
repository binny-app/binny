import { KIND_LABEL, type Schedule } from '../types';
import { toISODate } from './schedules';

/** Self haul / contractor: the user's own pickup (or landfill) day. */
export interface CustomPickup {
  method: 'contractor' | 'selfhaul';
  /** 0 = Sunday … 6 = Saturday. */
  weekday: number;
  /** 1 = every week, 2 = every 2 weeks. */
  every: 1 | 2;
  /** First pickup date, YYYY-MM-DD (sets which week for every-2-weeks). */
  start: string;
}

export const CUSTOM_ID = 'custom-pickup';
export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function methodLabel(m: CustomPickup['method']) {
  return m === 'contractor' ? 'Contractor' : 'Self haul';
}

export function customSummary(c: CustomPickup) {
  return `${c.every === 1 ? 'Every' : 'Every other'} ${WEEKDAY_NAMES[c.weekday]}`;
}

/** The next two dates that fall on `weekday`, from today (today counts). */
export function nextWeekdays(weekday: number, now = new Date()): [string, string] {
  const first = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ((weekday - now.getDay() + 7) % 7));
  const second = new Date(first.getFullYear(), first.getMonth(), first.getDate() + 7);
  return [toISODate(first), toISODate(second)];
}

/** Builds a schedule with ~3 years of dates from the user's choices. */
export function buildCustomSchedule(c: CustomPickup): Schedule {
  const [y, m, d] = c.start.split('-').map(Number);
  const dates: string[] = [];
  for (let i = 0; i < 160; i += c.every) {
    dates.push(toISODate(new Date(y, m - 1, d + i * 7)));
  }
  return { id: CUSTOM_ID, city: methodLabel(c.method), kind: 'garbage', zone: customSummary(c), dates };
}

/** "Garbage", "Recycling", or "Contractor pickup" / "Landfill day" for a custom day. */
export function binLabel(s: Schedule): string {
  if (s.id !== CUSTOM_ID) return KIND_LABEL[s.kind];
  return s.city === 'Contractor' ? 'Contractor pickup' : 'Landfill day';
}
