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
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { REMINDER_OPTIONS, reminderLabel, useSettings } from '../../src/store/useSettings';
import { ensurePermission } from '../../src/services/reminders';

const APP_VERSION = Constants.expoConfig?.version ?? '';
const FEEDBACK_EMAIL = 'usebinny@outlook.com';

export default function Settings() {
  const { remindersOn, reminder, setRemindersOn, setReminder } = useSettings();
  const [permission, setPermission] = useState<'granted' | 'denied' | 'undetermined'>('undetermined');

  const checkPermission = useCallback(() => {
    Notifications.getPermissionsAsync().then((p) => setPermission(p.status)).catch(() => {});
  }, []);

  useEffect(() => {
    checkPermission();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && checkPermission());
    return () => sub.remove();
  }, [checkPermission]);

  async function handleToggle(on: boolean) {
    setRemindersOn(on);
    if (on) {
      await ensurePermission();
      checkPermission();
    }
  }

  function handleReminderTime() {
    const labels = REMINDER_OPTIONS.map(reminderLabel);
    const pick = (i: number) => setReminder(REMINDER_OPTIONS[i]);
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Cancel', ...labels], cancelButtonIndex: 0, title: 'Remind me' },
        (index) => index > 0 && pick(index - 1)
      );
    } else {
      Alert.alert('Remind me', undefined, [
        ...labels.map((text, i) => ({ text, onPress: () => pick(i) })),
        { text: 'Cancel', style: 'cancel' as const },
      ]);
    }
  }

  const blocked = remindersOn && permission === 'denied';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* ── Reminders ── */}
        <Text style={styles.sectionLabel}>Reminders</Text>
        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={[styles.rowLabel, { flex: 1 }]}>Bin day reminders</Text>
            <Switch value={remindersOn} onValueChange={handleToggle} trackColor={{ true: '#000' }} />
          </View>
          <Divider />
          <TouchableOpacity
            style={styles.row}
            onPress={handleReminderTime}
            disabled={!remindersOn}
            activeOpacity={0.7}
          >
            <Text style={[styles.rowLabel, { flex: 1 }, !remindersOn && styles.dim]}>Remind me</Text>
            <Text style={[styles.rowValue, !remindersOn && styles.dim]}>{reminderLabel(reminder)}</Text>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
          {blocked && (
            <>
              <Divider />
              <TouchableOpacity style={styles.row} onPress={() => Linking.openSettings()} activeOpacity={0.7}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowLabel, styles.destructive]}>Notifications are off</Text>
                  <Text style={styles.rowHint}>Turn them on in iPhone Settings to get reminders.</Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* ── Support ── */}
        <Text style={styles.sectionLabel}>Support</Text>
        <View style={styles.section}>
          <ActionRow
            label="Send feedback"
            onPress={() => Linking.openURL(`mailto:${FEEDBACK_EMAIL}?subject=Binny%20feedback`)}
          />
        </View>

        {/* ── App Info ── */}
        <Text style={styles.sectionLabel}>App Info</Text>
        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={[styles.rowLabel, { flex: 1 }]}>Version</Text>
            <Text style={styles.rowValue}>{APP_VERSION}</Text>
          </View>
          <Divider />
          <View style={styles.row}>
            <Text style={[styles.rowLabel, { flex: 1 }]}>Schedules</Text>
            <Text style={styles.rowValue}>Cranbrook 2026–2027</Text>
          </View>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

function ActionRow({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.actionRow} onPress={onPress} activeOpacity={0.7}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.chevron}>›</Text>
    </TouchableOpacity>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFF' },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5E5',
  },
  pageTitle: { fontSize: 28, fontWeight: '700', color: '#000' },
  content: { paddingHorizontal: 20, paddingBottom: 48 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#9E9E9E',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginTop: 24,
  },
  section: {
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowLabel: { fontSize: 15, color: '#000' },
  rowHint: { fontSize: 11, color: '#C7C7CC', marginTop: 2 },
  rowValue: { fontSize: 15, color: '#9E9E9E', paddingLeft: 8 },
  chevron: { fontSize: 20, color: '#C7C7CC', marginLeft: 4 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: '#E5E5E5', marginLeft: 16 },
  destructive: { color: '#D32F2F' },
  dim: { opacity: 0.4 },
  bottomSpacer: { height: 8 },
});
