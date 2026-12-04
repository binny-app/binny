import * as Notifications from 'expo-notifications';
import { getSchedule, parseISODate } from '../data/schedules';
import { overrideKey, type ReminderOverride, type ReminderTime } from '../store/useSettings';
import { binLabel } from '../data/custom';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/** iOS keeps at most 64 pending local notifications per app; stay under it. */
const MAX_PENDING = 60;

export async function ensurePermission(): Promise<boolean> {
  const { status } = await Notifications.getPermissionsAsync();
  if (status === 'granted') return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.status === 'granted';
}

/**
 * Rebuilds every pending reminder from the user's slots. Cheap and idempotent,
 * so it runs whenever slots change and each time the app comes to the foreground
 * (which tops the queue back up as old reminders fire).
 */
export async function rescheduleAll(
  slotIds: (string | null)[],
  remindersOn: boolean,
  reminder: ReminderTime,
  overrides: Record<string, ReminderOverride> = {}
): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!remindersOn) return;

  const now = Date.now();
  const upcoming: { at: Date; title: string; body: string }[] = [];

  for (const id of new Set(slotIds.filter(Boolean) as string[])) {
    const s = getSchedule(id);
    if (!s) continue;
    const label = binLabel(s);
    const lower = label.toLowerCase();
    for (const day of s.dates) {
      const o = overrides[overrideKey(id, day)];
      if (o === 'off') continue;
      const r = o ?? reminder;
      const pickup = parseISODate(day);
      const at = parseISODate(day);
      at.setDate(at.getDate() + r.dayOffset);
      at.setHours(r.hour, r.minute ?? 0, 0, 0);
      if (at.getTime() <= now) continue;
      const when = pickup.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
      if (r.dayOffset === 0) {
        upcoming.push({ at, title: `${label} day today`, body: `Time to put your ${lower} bin out.` });
      } else if (r.dayOffset === -1) {
        upcoming.push({ at, title: `${label} day tomorrow`, body: `Put your ${lower} bin out tonight.` });
      } else {
        upcoming.push({ at, title: `${label} day is ${pickup.toLocaleDateString(undefined, { weekday: 'long' })}`, body: `Heads up: pickup is ${when}.` });
      }
    }
  }

  upcoming.sort((a, b) => a.at.getTime() - b.at.getTime());
  for (const r of upcoming.slice(0, MAX_PENDING)) {
    await Notifications.scheduleNotificationAsync({
      content: { title: r.title, body: r.body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at },
    });
  }
}
