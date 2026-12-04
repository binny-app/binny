import { useState } from 'react';
import { Alarm, Bell, Trash } from '../src/components/icons';
import { Keyboard, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppMark, BigButton, InlineIcon, Link, StepScreen } from '../src/components/ui';
import { AddressPicker, type AddressChoice } from '../src/components/AddressPicker';
import { CustomPickupForm, isCompleteCustom } from '../src/components/CustomPickupForm';
import { CUSTOM_ID, type CustomPickup } from '../src/data/custom';
import { addBins, useSlots } from '../src/store/useSlots';
import { useSettings } from '../src/store/useSettings';
import { ReminderPicker } from '../src/components/ReminderPicker';
import { ensurePermission } from '../src/services/reminders';
import { useTheme } from '../src/theme';

type Step = 'welcome' | 'address' | 'custom' | 'reminder' | 'notifications' | 'done';

export default function Onboarding() {
  const t = useTheme();
  const router = useRouter();
  const setCustom = useSlots((s) => s.setCustom);
  const { reminder, setReminder, setOnboarded } = useSettings();

  const [step, setStep] = useState<Step>('welcome');
  const [history, setHistory] = useState<Step[]>([]);
  const [dir, setDir] = useState<1 | -1>(1);
  const [address, setAddress] = useState<AddressChoice | null>(null);
  const [custom, setCustomDraft] = useState<Partial<CustomPickup>>({});

  const selfHaul = address?.service === 'selfhaul';
  const flow: Step[] = ['address', ...(selfHaul ? (['custom'] as Step[]) : []), 'reminder', 'notifications'];
  const stepNo = (s: Step) => `Step ${flow.indexOf(s) + 1}`;

  function go(next: Step) {
    Keyboard.dismiss();
    setDir(1);
    setHistory((h) => [...h, step]);
    setStep(next);
  }
  function back() {
    Keyboard.dismiss();
    setDir(-1);
    setHistory((h) => {
      const prev = h[h.length - 1];
      if (prev) setStep(prev);
      return h.slice(0, -1);
    });
  }
  function nextAfter(s: Step) {
    if (s === 'address') return go(selfHaul ? 'custom' : 'reminder');
    if (s === 'custom') return go('reminder');
    if (s === 'reminder') return go('notifications');
    return go('done');
  }

  function finish() {
    if (address?.service === 'automatic') {
      addBins([address.zones.garbageId, address.zones.recyclingId].filter(Boolean) as string[]);
    } else if (address?.service === 'selfhaul' && isCompleteCustom(custom)) {
      setCustom(custom);
      addBins([CUSTOM_ID]);
    }
    setOnboarded(true);
    router.replace('/');
  }

  const status = <StatusBar style={t.dark ? 'light' : 'dark'} />;
  const welcome = (
    <View style={styles.welcomeTop}>
      <AppMark />
      <Text style={[styles.welcomeSmall, { color: t.text }]}>Welcome to Binny</Text>
    </View>
  );

  let screen;
  switch (step) {
    case 'welcome':
      screen = (
        <StepScreen
          pageKey={step}
          direction={dir}
          centered
          onSkip={finish}
          header={welcome}
          title={<Text>Making garbage and recycling days easier</Text>}
          button={<BigButton label="Get started" onPress={() => go('address')} />}
        />
      );
      break;

    case 'address':
      screen = (
        <StepScreen
          pageKey={step}
          direction={dir}
          step={stepNo('address')}
          onBack={back}
          onSkip={finish}
          title={<Text>Select your address</Text>}
          button={
            <BigButton
              label={address ? 'Continue' : 'Skip'}
              muted={!address}
              onPress={() => (address ? nextAfter('address') : go('reminder'))}
            />
          }
        >
          <AddressPicker value={address} onChange={setAddress} />
          <Link label="View available areas" onPress={() => router.push('/areas')} />
        </StepScreen>
      );
      break;

    case 'custom':
      screen = (
        <StepScreen
          pageKey={step}
          direction={dir}
          step={stepNo('custom')}
          onBack={back}
          onSkip={finish}
          title={<Text>How does your <InlineIcon icon={Trash} /> garbage get picked up?</Text>}
          button={
            <BigButton
              label={isCompleteCustom(custom) ? 'Continue' : 'Skip'}
              muted={!isCompleteCustom(custom)}
              onPress={() => nextAfter('custom')}
            />
          }
        >
          <CustomPickupForm value={custom} onChange={setCustomDraft} />
        </StepScreen>
      );
      break;

    case 'reminder':
      screen = (
        <StepScreen
          pageKey={step}
          direction={dir}
          step={stepNo('reminder')}
          onBack={back}
          onSkip={finish}
          title={<Text>When should we <InlineIcon icon={Alarm} /> remind you?</Text>}
          button={<BigButton label="Continue" onPress={() => nextAfter('reminder')} />}
        >
          <View style={{ marginTop: 10 }}>
            <ReminderPicker value={reminder} onChange={setReminder} />
          </View>
        </StepScreen>
      );
      break;

    case 'notifications':
      screen = (
        <StepScreen
          pageKey={step}
          direction={dir}
          step={stepNo('notifications')}
          onBack={back}
          onSkip={finish}
          title={<Text>Enable <InlineIcon icon={Bell} /> notifications so you never miss bin day</Text>}
          button={<BigButton label="Next" onPress={async () => { await ensurePermission(); nextAfter('notifications'); }} />}
        />
      );
      break;

    default:
      screen = (
        <StepScreen
          pageKey={step}
          direction={dir}
          centered
          onBack={back}
          header={welcome}
          title={<Text>You're all set to go!</Text>}
          button={<BigButton label="Done" onPress={finish} />}
        />
      );
  }

  return (
    <>
      {status}
      {screen}
    </>
  );
}

const styles = StyleSheet.create({
  welcomeTop: { alignItems: 'center', marginBottom: 2 },
  welcomeSmall: { fontSize: 18, fontWeight: '500', marginTop: 18 },
});
