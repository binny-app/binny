import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { BigButton, Pill, PillGroup, StepScreen } from '../src/components/ui';
import { ReminderPicker } from '../src/components/ReminderPicker';
import { getSchedule, parseISODate } from '../src/data/schedules';
import { binLabel } from '../src/data/custom';
import { overrideKey, reminderLabel, useSettings, type ReminderTime } from '../src/store/useSettings';
import { KIND_EMOJI } from '../src/types';
import { useTheme } from '../src/theme';

type Mode = 'usual' | 'custom' | 'off';

/** Tap a pickup on the main screen: change the reminder for that one date. */
export default function PickupPanel() {
  const t = useTheme();
  const router = useRouter();
  const { id, date } = useLocalSearchParams<{ id: string; date: string }>();
  const { reminder, overrides, setOverride } = useSettings();
  const key = overrideKey(id, date);
  const current = overrides[key];

  const [mode, setMode] = useState<Mode>(current === 'off' ? 'off' : current ? 'custom' : 'usual');
  const [draft, setDraft] = useState<ReminderTime>(current && current !== 'off' ? current : reminder);

  const schedule = getSchedule(id);
  const pickup = parseISODate(date);
  const dayText = pickup.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  const at = parseISODate(date);
  const chosen = mode === 'custom' ? draft : reminder;
  at.setDate(at.getDate() + chosen.dayOffset);
  at.setHours(chosen.hour, chosen.minute ?? 0, 0, 0);
  const passed = mode !== 'off' && at.getTime() <= Date.now();

  function save() {
    setOverride(key, mode === 'usual' ? null : mode === 'off' ? 'off' : draft);
    router.back();
  }

  return (
    <>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <StepScreen
        sheet
        backIcon="close"
        onBack={() => router.back()}
        step={schedule ? `${KIND_EMOJI[schedule.kind]}  ${binLabel(schedule)}` : undefined}
        title={<Text>{dayText}</Text>}
        button={<BigButton label="Save" onPress={save} />}
      >
        <Text style={[styles.q, { color: t.textSecondary }]}>Reminder for this pickup</Text>
        <PillGroup>
          <Pill label="Usual" selected={mode === 'usual'} onPress={() => setMode('usual')} />
          <Pill label="Change for this day" selected={mode === 'custom'} onPress={() => setMode('custom')} />
          <Pill label="No reminder" selected={mode === 'off'} onPress={() => setMode('off')} />
        </PillGroup>

        {mode === 'usual' && (
          <Text style={[styles.note, { color: t.textSecondary }]}>{reminderLabel(reminder)}</Text>
        )}
        {mode === 'custom' && (
          <View style={{ marginTop: 6 }}>
            <ReminderPicker value={draft} onChange={setDraft} offsets={[0, -1, -2, -3, -7]} />
          </View>
        )}
        {passed && (
          <Text style={[styles.note, { color: t.danger }]}>That time has already passed, so there won't be a reminder.</Text>
        )}
      </StepScreen>
    </>
  );
}

const styles = StyleSheet.create({
  q: { fontSize: 16, fontWeight: '600', marginTop: 20, marginBottom: -12 },
  note: { fontSize: 15, marginTop: 14, lineHeight: 20 },
});
