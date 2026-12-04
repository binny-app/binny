import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TopBar } from '../src/components/ui';
import { dayLabel, getSchedule, parseISODate, toISODate } from '../src/data/schedules';
import { useSlots } from '../src/store/useSlots';
import { useTheme } from '../src/theme';
import { KIND_EMOJI, type Schedule } from '../src/types';
import { binLabel } from '../src/data/custom';

/** How many pickup days to list. */
const MAX_DAYS = 30;

export default function Upcoming() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const slots = useSlots((s) => s.slots);
  const today = toISODate(new Date());

  // date -> schedules collected that day, soonest first
  const byDate = new Map<string, Schedule[]>();
  for (const s of slots.map((id) => getSchedule(id)).filter((x): x is Schedule => !!x)) {
    for (const d of s.dates) if (d >= today) byDate.set(d, [...(byDate.get(d) ?? []), s]);
  }
  const days = [...byDate.keys()].sort().slice(0, MAX_DAYS);

  return (
    <View style={[styles.flex, { backgroundColor: t.bg, paddingTop: insets.top }]}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <TopBar onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: insets.bottom + 40 }} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: t.text }]}>Upcoming</Text>
        {days.length === 0 && (
          <Text style={[styles.empty, { color: t.textSecondary }]}>Add a bin and your pickup days show up here.</Text>
        )}
        {days.map((d) => {
          const date = parseISODate(d);
          return (
            <View key={d} style={[styles.day, { borderBottomColor: t.separator }]}>
              <View style={styles.dayHead}>
                <Text style={[styles.dayNum, { color: t.text }]}>{String(date.getDate()).padStart(2, '0')}</Text>
                <View>
                  <Text style={[styles.dayName, { color: d === today ? t.danger : t.textSecondary }]}>{dayLabel(d)}</Text>
                  <Text style={[styles.month, { color: t.textTertiary }]}>{date.toLocaleDateString(undefined, { month: 'long' })}</Text>
                </View>
              </View>
              {byDate.get(d)!.map((s) => (
                <View key={s.id} style={styles.binRow}>
                  <Text style={styles.emoji}>{KIND_EMOJI[s.kind]}</Text>
                  <Text style={[styles.binLabel, { color: t.text }]}>{binLabel(s)}</Text>
                  <Text style={[styles.zone, { color: t.textTertiary }]}>{s.zone}</Text>
                </View>
              ))}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  title: { fontSize: 34, fontWeight: '800', letterSpacing: -0.6, marginTop: 8, marginBottom: 8 },
  empty: { fontSize: 16, marginTop: 16 },
  day: { paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth },
  dayHead: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 },
  dayNum: { fontSize: 34, fontWeight: '800', letterSpacing: -1, width: 48 },
  dayName: { fontSize: 15, fontWeight: '600' },
  month: { fontSize: 13, fontWeight: '500' },
  binRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingLeft: 60 },
  emoji: { fontSize: 16, marginRight: 10 },
  binLabel: { flex: 1, fontSize: 17, fontWeight: '600' },
  zone: { fontSize: 15, fontWeight: '500' },
});
