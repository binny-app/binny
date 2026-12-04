import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useSlots } from '../../src/store/useSlots';
import { dayLabel, getSchedule, toISODate } from '../../src/data/schedules';
import { KIND_EMOJI, KIND_LABEL, type Schedule } from '../../src/types';

/** How many upcoming pickups to list. */
const MAX_ROWS = 40;

interface Pickup {
  key: string;
  date: string;
  schedule: Schedule;
}

export default function Upcoming() {
  const slots = useSlots((s) => s.slots);
  const today = toISODate(new Date());

  const pickups: Pickup[] = slots
    .map((id) => getSchedule(id))
    .filter((s): s is Schedule => !!s)
    .flatMap((s) => s.dates.filter((d) => d >= today).map((date) => ({ key: `${s.id}-${date}`, date, schedule: s })))
    .sort((a, b) => a.date.localeCompare(b.date) || a.schedule.kind.localeCompare(b.schedule.kind))
    .slice(0, MAX_ROWS);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Text style={styles.title}>Upcoming</Text>
      </View>

      {pickups.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="calendar-outline" size={48} color="#E5E5E5" />
          <Text style={styles.emptyTitle}>No pickups yet</Text>
          <Text style={styles.emptySub}>
            Add a bin on the Home tab{'\n'}and your pickup days show up here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={pickups}
          keyExtractor={(item) => item.key}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>{KIND_EMOJI[item.schedule.kind]}</Text>
              </View>
              <View style={styles.rowInfo}>
                <Text style={styles.rowName}>{KIND_LABEL[item.schedule.kind]}</Text>
                <Text style={styles.rowLabel}>{item.schedule.zone}</Text>
              </View>
              <View style={styles.rowRight}>
                <Text style={styles.rowTime}>{dayLabel(item.date)}</Text>
              </View>
            </View>
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFF' },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5E5',
  },
  title: { fontSize: 28, fontWeight: '700', color: '#000' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#000', marginTop: 16 },
  emptySub: { fontSize: 14, color: '#9E9E9E', textAlign: 'center', lineHeight: 20, marginTop: 8 },
  list: { paddingVertical: 8 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14 },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F0F0F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarText: { fontSize: 20 },
  rowInfo: { flex: 1 },
  rowName: { fontSize: 15, fontWeight: '600', color: '#000' },
  rowLabel: { fontSize: 13, color: '#9E9E9E', marginTop: 2 },
  rowRight: { alignItems: 'flex-end', marginLeft: 8 },
  rowTime: { fontSize: 13, color: '#000' },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: '#F0F0F0', marginLeft: 78 },
});
