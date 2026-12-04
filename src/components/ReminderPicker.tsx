import { StyleSheet, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Pill, PillGroup } from './ui';
import { offsetLabel, type ReminderTime } from '../store/useSettings';
import { useTheme } from '../theme';

/**
 * Which day (pills) and what time (iOS wheel).
 * `offsets` lists the day choices, e.g. [-1, 0] or [-1, 0, -2, -3, -7].
 */
export function ReminderPicker({ value, onChange, offsets = [-1, 0] }: {
  value: ReminderTime;
  onChange: (r: ReminderTime) => void;
  offsets?: number[];
}) {
  const t = useTheme();
  const date = new Date();
  date.setHours(value.hour, value.minute, 0, 0);

  return (
    <View>
      <PillGroup>
        {offsets.map((o) => (
          <Pill key={o} label={offsetLabel(o)} selected={value.dayOffset === o} onPress={() => onChange({ ...value, dayOffset: o })} />
        ))}
      </PillGroup>
      <View style={[styles.wheel, { backgroundColor: t.surface }]}>
        <DateTimePicker
          value={date}
          mode="time"
          display="spinner"
          minuteInterval={15}
          themeVariant={t.dark ? 'dark' : 'light'}
          textColor={t.text}
          onChange={(_, d) => d && onChange({ ...value, hour: d.getHours(), minute: d.getMinutes() })}
          style={styles.picker}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wheel: { borderRadius: 22, marginTop: 16, overflow: 'hidden', alignItems: 'center' },
  picker: { height: 190, alignSelf: 'stretch' },
});
