import { useEffect, useState } from 'react';
import { AppState, StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { BinMark } from '../src/components/BinMark';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSlots } from '../src/store/useSlots';
import { useSettings } from '../src/store/useSettings';
import { rescheduleAll } from '../src/services/reminders';
import { useTheme } from '../src/theme';

SplashScreen.preventAutoHideAsync();

/**
 * Same idea as Nudge's: the iOS launch screen hands over to this one, where
 * the bin grows in (0.88 -> 1 over 0.8 s), holds for 1.2 s, then fades away.
 */
function AppSplash({ onDone }: { onDone: () => void }) {
  const scale = useSharedValue(0.88);
  const opacity = useSharedValue(0);
  const fade = useSharedValue(1);
  const mark = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ scale: scale.value }] }));
  const screen = useAnimatedStyle(() => ({ opacity: fade.value }));

  useEffect(() => {
    scale.value = withTiming(1, { duration: 800, easing: Easing.out(Easing.ease) });
    opacity.value = withTiming(1, { duration: 400 });
    const t = setTimeout(() => {
      fade.value = withTiming(0, { duration: 250 });
      setTimeout(onDone, 260);
    }, 1200);
    return () => clearTimeout(t);
  }, []);

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.splash, screen]}>
      <Animated.View style={mark}>
        <BinMark height={100} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  splash: { backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', zIndex: 10 },
});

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
  const [splashDone, setSplashDone] = useState(false);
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
      {!splashDone && <AppSplash onDone={() => setSplashDone(true)} />}
    </GestureHandlerRootView>
  );
}
