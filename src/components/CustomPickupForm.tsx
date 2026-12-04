import { StyleSheet, Text, View } from 'react-native';
import { Pill, PillGroup } from './ui';
import { nextWeekdays, WEEKDAY_SHORT, type CustomPickup } from '../data/custom';
import { dayLabel } from '../data/schedules';
import { useTheme } from '../theme';

/** Contractor or self haul, which weekday, how often, and (every 2 weeks) which week. */
export function CustomPickupForm({ value, onChange }: {
  value: Partial<CustomPickup>;
  onChange: (v: Partial<CustomPickup>) => void;
}) {
  const t = useTheme();
  const weeks = value.weekday !== undefined ? nextWeekdays(value.weekday) : null;

  function set(patch: Partial<CustomPickup>) {
    const next = { ...value, ...patch };
    // Keep the start date on the chosen weekday; default to the nearest one.
    if (next.weekday !== undefined) {
      const [a, b] = nextWeekdays(next.weekday);
      if (next.start !== a && next.start !== b) next.start = a;
      if (next.every === 1) next.start = a;
    }
    onChange(next);
  }

  return (
    <View>
      <PillGroup>
        <Pill label="Contractor pickup" selected={value.method === 'contractor'} onPress={() => set({ method: 'contractor' })} />
        <Pill label="I take it to the landfill" selected={value.method === 'selfhaul'} onPress={() => set({ method: 'selfhaul' })} />
      </PillGroup>

      {value.method && (
        <>
          <Text style={[styles.q, { color: t.textSecondary }]}>
            {value.method === 'contractor' ? 'Which day do they pick up?' : 'Which day do you usually go?'}
          </Text>
          <PillGroup>
            {WEEKDAY_SHORT.map((d, i) => (
              <Pill key={d} label={d} selected={value.weekday === i} onPress={() => set({ weekday: i })} />
            ))}
          </PillGroup>
        </>
      )}

      {value.weekday !== undefined && (
        <>
          <Text style={[styles.q, { color: t.textSecondary }]}>How often?</Text>
          <PillGroup>
            <Pill label="Every week" selected={value.every === 1} onPress={() => set({ every: 1 })} />
            <Pill label="Every 2 weeks" selected={value.every === 2} onPress={() => set({ every: 2 })} />
          </PillGroup>
        </>
      )}

      {value.every === 2 && weeks && (
        <>
          <Text style={[styles.q, { color: t.textSecondary }]}>When's the next one?</Text>
          <PillGroup>
            {weeks.map((d) => (
              <Pill key={d} label={dayLabel(d)} selected={value.start === d} onPress={() => set({ start: d })} />
            ))}
          </PillGroup>
        </>
      )}
    </View>
  );
}

export function isCompleteCustom(v: Partial<CustomPickup>): v is CustomPickup {
  return !!v.method && v.weekday !== undefined && !!v.every && !!v.start;
}

const styles = StyleSheet.create({
  q: { fontSize: 16, fontWeight: '600', marginTop: 26, marginBottom: -12 },
});
