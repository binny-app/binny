import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSlots } from '../src/store/useSlots';
import { useSettings } from '../src/store/useSettings';
import { rescheduleAll } from '../src/services/reminders';
import { useTheme } from '../src/theme';

SplashScreen.preventAutoHideAsync();

function resync() {
  const { slots } = useSlots.getState();
  const { remindersOn, reminder, overrides } = useSettings.getState();
  rescheduleAll(slots, remindersOn, reminder, overrides).catch(() => {});
}

/** True once both saved stores are loaded, so returning users never see onboarding flash. */
function useHydrated() {
  const check = () => useSlots.persist.hasHydrated() && useSettings.persist.hasHydrated();
  const [ready, setReady] = useState(check);
  useEffect(() => {
    const a = useSlots.persist.onFinishHydration(() => setReady(check()));
    const b = useSettings.persist.onFinishHydration(() => setReady(check()));
    setReady(check());
    return () => { a(); b(); };
  }, []);
  return ready;
}

export default function RootLayout() {
  const t = useTheme();
  const ready = useHydrated();
  const slots = useSlots((s) => s.slots);
  const remindersOn = useSettings((s) => s.remindersOn);
  const reminder = useSettings((s) => s.reminder);
  const overrides = useSettings((s) => s.overrides);
  const custom = useSlots((s) => s.custom);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  // Keep reminders in sync with the bins and settings, and top them up on every foreground.
  useEffect(() => {
    if (ready) resync();
  }, [ready, slots, custom, remindersOn, reminder, overrides]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') resync();
    });
    return () => sub.remove();
  }, []);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: t.bg }}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="add" options={{ presentation: 'modal' }} />
        <Stack.Screen name="areas" options={{ presentation: 'modal' }} />
        <Stack.Screen name="reminder" options={{ presentation: 'modal' }} />
        <Stack.Screen name="pickup" options={{ presentation: 'modal' }} />
        <Stack.Screen name="settings" />
        <Stack.Screen name="upcoming" />
      </Stack>
    </GestureHandlerRootView>
  );
}
