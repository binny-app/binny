import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

/** When the reminder fires, relative to pickup day. */
export interface ReminderTime {
  /** -1 = the evening before, 0 = the morning of. */
  dayOffset: -1 | 0;
  /** Local hour, 0-23. */
  hour: number;
}

export const REMINDER_OPTIONS: ReminderTime[] = [
  { dayOffset: -1, hour: 17 },
  { dayOffset: -1, hour: 18 },
  { dayOffset: -1, hour: 19 },
  { dayOffset: -1, hour: 20 },
  { dayOffset: -1, hour: 21 },
  { dayOffset: 0, hour: 6 },
  { dayOffset: 0, hour: 7 },
];

export function reminderLabel(r: ReminderTime): string {
  const h = r.hour % 12 === 0 ? 12 : r.hour % 12;
  const time = `${h}:00 ${r.hour < 12 ? 'AM' : 'PM'}`;
  return r.dayOffset === -1 ? `Night before, ${time}` : `Morning of, ${time}`;
}

/** Short form for pills: "7:00 PM". */
export function reminderTimeLabel(r: ReminderTime): string {
  const h = r.hour % 12 === 0 ? 12 : r.hour % 12;
  return `${h}:00 ${r.hour < 12 ? 'AM' : 'PM'}`;
}

interface SettingsState {
  /** First-run onboarding finished (or skipped). */
  onboarded: boolean;
  remindersOn: boolean;
  reminder: ReminderTime;
  setOnboarded: (done: boolean) => void;
  setRemindersOn: (on: boolean) => void;
  setReminder: (r: ReminderTime) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      onboarded: false,
      remindersOn: true,
      reminder: { dayOffset: -1, hour: 19 },
      setOnboarded: (onboarded) => set({ onboarded }),
      setRemindersOn: (remindersOn) => set({ remindersOn }),
      setReminder: (reminder) => set({ reminder }),
    }),
    { name: '@binny_settings', storage: createJSONStorage(() => AsyncStorage) }
  )
);
