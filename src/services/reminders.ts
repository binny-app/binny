import * as Notifications from 'expo-notifications';
import { getSchedule, parseISODate } from '../data/schedules';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/** Evening-before reminder time (local). */
const REMIND_HOUR = 19;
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
export async function rescheduleAll(slotIds: (string | null)[]): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();

  const now = Date.now();
  const upcoming: { at: Date; title: string; body: string }[] = [];

  for (const id of new Set(slotIds.filter(Boolean) as string[])) {
    const s = getSchedule(id);
    if (!s) continue;
    const label = s.kind === 'garbage' ? 'Garbage' : 'Recycling';
    for (const day of s.dates) {
      const at = parseISODate(day);
      at.setDate(at.getDate() - 1);
      at.setHours(REMIND_HOUR, 0, 0, 0);
      if (at.getTime() <= now) continue;
      upcoming.push({ at, title: `${label} day tomorrow`, body: `Put your ${label.toLowerCase()} bin out tonight.` });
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
