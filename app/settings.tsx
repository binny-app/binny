import { useCallback, useEffect, useState } from 'react';
import {
  ActionSheetIOS,
  Alert,
  AppState,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { TopBar } from '../src/components/ui';
import { getSchedule } from '../src/data/schedules';
import { useSlots } from '../src/store/useSlots';
import { REMINDER_OPTIONS, reminderLabel, useSettings } from '../src/store/useSettings';
import { ensurePermission } from '../src/services/reminders';
import { useTheme, type Theme } from '../src/theme';
import { KIND_EMOJI, KIND_LABEL, type Schedule } from '../src/types';

const APP_VERSION = Constants.expoConfig?.version ?? '';
const FEEDBACK_EMAIL = 'usebinny@outlook.com';

export default function Settings() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { slots, removeSlot } = useSlots();
  const { remindersOn, reminder, setRemindersOn, setReminder, setOnboarded } = useSettings();
  const [permission, setPermission] = useState<'granted' | 'denied' | 'undetermined'>('undetermined');

  const checkPermission = useCallback(() => {
    Notifications.getPermissionsAsync().then((p) => setPermission(p.status)).catch(() => {});
  }, []);

  useEffect(() => {
    checkPermission();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && checkPermission());
    return () => sub.remove();
  }, [checkPermission]);

  const bins = slots
    .map((id, slot) => ({ slot, schedule: getSchedule(id) }))
    .filter((b): b is { slot: number; schedule: Schedule } => !!b.schedule);

  function sheet(title: string, options: string[], onPick: (i: number) => void, destructive?: number) {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { title, options: ['Cancel', ...options], cancelButtonIndex: 0, destructiveButtonIndex: destructive !== undefined ? destructive + 1 : undefined },
        (i) => i > 0 && onPick(i - 1)
      );
    } else {
      Alert.alert(title, undefined, [
        ...options.map((text, i) => ({ text, onPress: () => onPick(i) })),
        { text: 'Cancel', style: 'cancel' as const },
      ]);
    }
  }

  async function handleToggle(on: boolean) {
    setRemindersOn(on);
    if (on) {
      await ensurePermission();
      checkPermission();
    }
  }

  const s = makeStyles(t);
  const blocked = remindersOn && permission === 'denied';

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <TopBar onBack={() => router.back()} />
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 40 }]} showsVerticalScrollIndicator={false}>
        <Text style={s.title}>Settings</Text>

        <Text style={s.section}>Your bins</Text>
        {bins.length === 0 && <Text style={s.hint}>No bins yet. Tap + on the main screen to add one.</Text>}
        {bins.map(({ slot, schedule }) => (
          <TouchableOpacity
            key={schedule.id}
            style={s.row}
            activeOpacity={0.7}
            onPress={() =>
              sheet(`${KIND_LABEL[schedule.kind]} · ${schedule.zone}`, ['Change zone', 'Remove bin'], (i) => {
                if (i === 0) router.push({ pathname: '/add', params: { slot: String(slot) } });
                if (i === 1) removeSlot(slot);
              }, 1)
            }
          >
            <Text style={s.emoji}>{KIND_EMOJI[schedule.kind]}</Text>
            <Text style={s.label}>{KIND_LABEL[schedule.kind]}</Text>
            <View style={s.pill}><Text style={s.pillText}>{schedule.zone}</Text></View>
          </TouchableOpacity>
        ))}

        <Text style={s.section}>Reminders</Text>
        <View style={s.row}>
          <Text style={s.label}>Bin day reminders</Text>
          <Switch value={remindersOn} onValueChange={handleToggle} trackColor={{ true: t.accent }} />
        </View>
        <TouchableOpacity
          style={[s.row, !remindersOn && { opacity: 0.4 }]}
          disabled={!remindersOn}
          activeOpacity={0.7}
          onPress={() => sheet('Remind me', REMINDER_OPTIONS.map(reminderLabel), (i) => setReminder(REMINDER_OPTIONS[i]))}
        >
          <Text style={s.label}>Remind me</Text>
          <View style={s.pill}><Text style={s.pillText}>{reminderLabel(reminder)}</Text></View>
        </TouchableOpacity>
        {blocked && (
          <TouchableOpacity style={s.row} activeOpacity={0.7} onPress={() => Linking.openSettings()}>
            <View style={{ flex: 1 }}>
              <Text style={[s.label, { color: t.danger }]}>Notifications are off</Text>
              <Text style={s.rowHint}>Turn them on in iPhone Settings to get reminders.</Text>
            </View>
          </TouchableOpacity>
        )}

        <Text style={s.section}>Support</Text>
        <TouchableOpacity
          style={s.row}
          activeOpacity={0.7}
          onPress={() => Linking.openURL(`mailto:${FEEDBACK_EMAIL}?subject=Binny%20feedback`)}
        >
          <Text style={s.label}>Send feedback</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={s.row}
          activeOpacity={0.7}
          onPress={() => { setOnboarded(false); router.replace('/onboarding'); }}
        >
          <Text style={s.label}>Show welcome again</Text>
        </TouchableOpacity>

        <Text style={s.footer}>Binny {APP_VERSION} · Cranbrook schedules 2026–2027</Text>
      </ScrollView>
    </View>
  );
}

function makeStyles(t: Theme) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.bg },
    content: { paddingHorizontal: 24 },
    title: { fontSize: 34, fontWeight: '800', letterSpacing: -0.6, color: t.text, marginTop: 8 },
    section: { fontSize: 15, fontWeight: '600', color: t.textSecondary, marginTop: 30, marginBottom: 2 },
    hint: { fontSize: 15, color: t.textSecondary, marginTop: 8 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: t.surface,
      borderRadius: 20,
      paddingHorizontal: 20,
      minHeight: 62,
      paddingVertical: 12,
      marginTop: 8,
    },
    emoji: { fontSize: 20, marginRight: 12 },
    label: { flex: 1, fontSize: 17, fontWeight: '500', color: t.text },
    rowHint: { fontSize: 13, color: t.textSecondary, marginTop: 3 },
    pill: { backgroundColor: t.pill, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 },
    pillText: { fontSize: 15, fontWeight: '500', color: t.text },
    footer: { fontSize: 13, color: t.textTertiary, textAlign: 'center', marginTop: 36 },
  });
}
