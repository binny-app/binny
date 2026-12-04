import { useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { BigButton, StepScreen } from '../src/components/ui';
import { ReminderPicker } from '../src/components/ReminderPicker';
import { useSettings } from '../src/store/useSettings';
import { useTheme } from '../src/theme';

/** Settings → Remind me: the usual reminder for every pickup. */
export default function ReminderPanel() {
  const t = useTheme();
  const router = useRouter();
  const { reminder, setReminder } = useSettings();
  const [draft, setDraft] = useState(reminder);

  return (
    <>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <StepScreen
        sheet
        backIcon="close"
        onBack={() => router.back()}
        title={<Text>When should we remind you?</Text>}
        button={<BigButton label="Save" onPress={() => { setReminder(draft); router.back(); }} />}
      >
        <View style={{ marginTop: 10 }}>
          <ReminderPicker value={draft} onChange={setDraft} />
        </View>
      </StepScreen>
    </>
  );
}
