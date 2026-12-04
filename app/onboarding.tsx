import { useState } from 'react';
import { ActionSheetIOS, Alert, Platform, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppMark, BigButton, InlineIcon, Pill, PillGroup, StepScreen, ValueRow } from '../src/components/ui';
import { SCHEDULES } from '../src/data/schedules';
import { useSlots } from '../src/store/useSlots';
import { REMINDER_OPTIONS, reminderLabel, reminderTimeLabel, useSettings } from '../src/store/useSettings';
import { ensurePermission } from '../src/services/reminders';
import { useTheme } from '../src/theme';
import type { BinKind } from '../src/types';

const CITIES = ['Cranbrook'];
const zonesFor = (kind: BinKind) => SCHEDULES.filter((s) => s.kind === kind);

export default function Onboarding() {
  const t = useTheme();
  const router = useRouter();
  const { slots, setSlot } = useSlots();
  const { reminder, setReminder, setOnboarded } = useSettings();

  const [step, setStep] = useState(0);
  const [city, setCity] = useState<string>('Cranbrook');
  const [garbage, setGarbage] = useState<string | null>(null);
  const [recycling, setRecycling] = useState<string | null>(null);

  const next = () => setStep((s) => s + 1);
  const back = () => setStep((s) => Math.max(0, s - 1));

  function finish() {
    // Put the chosen bins in the first free slots (skip any the user already has).
    const current = [...useSlots.getState().slots];
    for (const id of [garbage, recycling]) {
      if (!id || current.includes(id)) continue;
      const free = current.indexOf(null);
      if (free === -1) break;
      current[free] = id;
      setSlot(free, id);
    }
    setOnboarded(true);
    router.replace('/');
  }

  function pickReminder() {
    const labels = REMINDER_OPTIONS.map(reminderLabel);
    const pick = (i: number) => setReminder(REMINDER_OPTIONS[i]);
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Cancel', ...labels], cancelButtonIndex: 0, title: 'Remind me' },
        (i) => i > 0 && pick(i - 1)
      );
    } else {
      Alert.alert('Remind me', undefined, [
        ...labels.map((text, i) => ({ text, onPress: () => pick(i) })),
        { text: 'Cancel', style: 'cancel' as const },
      ]);
    }
  }

  const status = <StatusBar style={t.dark ? 'light' : 'dark'} />;
  const WELCOME = (
    <View style={styles.welcomeTop}>
      <AppMark />
      <Text style={[styles.welcomeSmall, { color: t.text }]}>Welcome to Binny</Text>
    </View>
  );

  // 0 — Welcome
  if (step === 0) {
    return (
      <>
        {status}
        <StepScreen
          centered
          onSkip={finish}
          header={WELCOME}
          title={<Text>Bin day,{'\n'}handled.</Text>}
          button={<BigButton label="Get started" onPress={next} />}
        />
      </>
    );
  }

  // 1 — City
  if (step === 1) {
    return (
      <>
        {status}
        <StepScreen
          step="Step 1"
          onBack={back}
          onSkip={finish}
          title={<Text>Pick your <InlineIcon name="location-outline" /> city</Text>}
          button={<BigButton label="Continue" onPress={next} />}
        >
          <PillGroup>
            {CITIES.map((c) => <Pill key={c} label={c} selected={city === c} onPress={() => setCity(c)} />)}
          </PillGroup>
          <Text style={[styles.hint, { color: t.textSecondary }]}>More cities coming soon.</Text>
        </StepScreen>
      </>
    );
  }

  // 2 — Garbage zone
  if (step === 2) {
    return (
      <>
        {status}
        <StepScreen
          step="Step 2"
          onBack={back}
          onSkip={finish}
          title={<Text>Which <InlineIcon name="trash-outline" /> garbage zone are you in?</Text>}
          button={<BigButton label={garbage ? 'Continue' : 'Skip'} muted={!garbage} onPress={next} />}
        >
          <PillGroup>
            {zonesFor('garbage').map((s) => (
              <Pill key={s.id} label={s.zone} selected={garbage === s.id} onPress={() => setGarbage(garbage === s.id ? null : s.id)} />
            ))}
          </PillGroup>
          <Text style={[styles.hint, { color: t.textSecondary }]}>It's on your city's collection calendar.</Text>
        </StepScreen>
      </>
    );
  }

  // 3 — Recycling zone
  if (step === 3) {
    return (
      <>
        {status}
        <StepScreen
          step="Step 3"
          onBack={back}
          onSkip={finish}
          title={<Text>And your <InlineIcon name="sync-outline" /> recycling zone?</Text>}
          button={<BigButton label={recycling ? 'Continue' : 'Skip'} muted={!recycling} onPress={next} />}
        >
          <PillGroup>
            {zonesFor('recycling').map((s) => (
              <Pill key={s.id} label={s.zone.replace('Zone ', '')} selected={recycling === s.id} onPress={() => setRecycling(recycling === s.id ? null : s.id)} />
            ))}
          </PillGroup>
        </StepScreen>
      </>
    );
  }

  // 4 — Reminder time
  if (step === 4) {
    return (
      <>
        {status}
        <StepScreen
          step="Step 4"
          onBack={back}
          onSkip={finish}
          title={<Text>When should we <InlineIcon name="alarm-outline" /> remind you?</Text>}
          button={<BigButton label="Continue" onPress={next} />}
        >
          <View style={{ marginTop: 24 }}>
            <ValueRow
              label={reminder.dayOffset === -1 ? 'Night before' : 'Morning of'}
              value={reminderTimeLabel(reminder)}
              onPress={pickReminder}
            />
          </View>
        </StepScreen>
      </>
    );
  }

  // 5 — Notifications
  if (step === 5) {
    return (
      <>
        {status}
        <StepScreen
          step="Step 5"
          onBack={back}
          onSkip={finish}
          title={<Text>Enable <InlineIcon name="notifications-outline" /> notifications so you never miss bin day</Text>}
          button={<BigButton label="Next" onPress={async () => { await ensurePermission(); next(); }} />}
        />
      </>
    );
  }

  // 6 — All set
  return (
    <>
      {status}
      <StepScreen
        centered
        onBack={back}
        header={WELCOME}
        title={<Text>You're all set to go!</Text>}
        button={<BigButton label="Done" onPress={finish} />}
      />
    </>
  );
}

const styles = StyleSheet.create({
  welcomeTop: { alignItems: 'center', marginBottom: 14 },
  welcomeSmall: { fontSize: 18, fontWeight: '500', marginTop: 18 },
  hint: { fontSize: 15, marginTop: 16 },
});
