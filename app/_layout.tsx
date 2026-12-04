import { useEffect } from 'react';
import { AppState } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSlots } from '../src/store/useSlots';
import { useSettings } from '../src/store/useSettings';
import { rescheduleAll } from '../src/services/reminders';

SplashScreen.preventAutoHideAsync();

function resync() {
  const { slots } = useSlots.getState();
  const { remindersOn, reminder } = useSettings.getState();
  rescheduleAll(slots, remindersOn, reminder).catch(() => {});
}

export default function RootLayout() {
  const slots = useSlots((s) => s.slots);
  const remindersOn = useSettings((s) => s.remindersOn);
  const reminder = useSettings((s) => s.reminder);

  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  // Keep reminders in sync with the bins and settings, and top them up on every foreground.
  useEffect(() => {
    resync();
  }, [slots, remindersOn, reminder]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') resync();
    });
    return () => sub.remove();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="add" options={{ presentation: 'modal' }} />
      </Stack>
    </GestureHandlerRootView>
  );
}
