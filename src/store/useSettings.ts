import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

/** When a reminder fires, relative to pickup day. */
export interface ReminderTime {
  /** 0 = day of, -1 = night before, -2 / -3 / -7 = days before (per-date only). */
  dayOffset: number;
  /** Local time. */
  hour: number;
  minute: number;
}

/** A change for one pickup: its own time, or no reminder at all. */
export type ReminderOverride = ReminderTime | 'off';

/** Key for one bin on one date. */
export const overrideKey = (scheduleId: string, date: string) => `${scheduleId}|${date}`;

export function timeLabel(r: { hour: number; minute: number }): string {
  const h = r.hour % 12 === 0 ? 12 : r.hour % 12;
  return `${h}:${String(r.minute).padStart(2, '0')} ${r.hour < 12 ? 'AM' : 'PM'}`;
}

export function offsetLabel(dayOffset: number): string {
  if (dayOffset === 0) return 'Day of';
  if (dayOffset === -1) return 'Night before';
  if (dayOffset === -7) return 'A week before';
  return `${-dayOffset} days before`;
}

/** "Night before, 9:00 PM". */
export function reminderLabel(r: ReminderTime): string {
  return `${offsetLabel(r.dayOffset)}, ${timeLabel(r)}`;
}

interface SettingsState {
  /** First-run onboarding finished (or skipped). */
  onboarded: boolean;
  remindersOn: boolean;
  reminder: ReminderTime;
  /** Per-pickup changes, keyed by overrideKey(). */
  overrides: Record<string, ReminderOverride>;
  setOnboarded: (done: boolean) => void;
  setRemindersOn: (on: boolean) => void;
  setReminder: (r: ReminderTime) => void;
  /** Pass null to go back to the usual reminder. */
  setOverride: (key: string, o: ReminderOverride | null) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      onboarded: false,
      remindersOn: true,
      reminder: { dayOffset: -1, hour: 19, minute: 0 },
      overrides: {},
      setOnboarded: (onboarded) => set({ onboarded }),
      setRemindersOn: (remindersOn) => set({ remindersOn }),
      setReminder: (reminder) => set({ reminder }),
      setOverride: (key, o) =>
        set((s) => {
          const overrides = { ...s.overrides };
          if (o === null) delete overrides[key];
          else overrides[key] = o;
          return { overrides };
        }),
    }),
    {
      name: '@binny_settings',
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
      // v0 had no minutes and no per-date changes.
      migrate: (old: any) => ({
        ...old,
        reminder: { minute: 0, ...(old?.reminder ?? { dayOffset: -1, hour: 19 }) },
        overrides: old?.overrides ?? {},
      }),
    }
  )
);
