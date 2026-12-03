import { useEffect } from 'react';
import { AppState } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSlots } from '../src/store/useSlots';
import { rescheduleAll } from '../src/services/reminders';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const slots = useSlots((s) => s.slots);

  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  // Keep reminders in sync with the slots, and top them up on every foreground.
  useEffect(() => {
    rescheduleAll(slots).catch(() => {});
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') rescheduleAll(useSlots.getState().slots).catch(() => {});
    });
    return () => sub.remove();
  }, [slots]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="add" options={{ presentation: 'modal' }} />
      </Stack>
    </GestureHandlerRootView>
  );
}
