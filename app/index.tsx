import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSlots } from '../src/store/useSlots';
import { getSchedule, nextPickup, parseISODate } from '../src/data/schedules';
import { common } from '../src/styles/common';

function formatDay(iso: string) {
  return parseISODate(iso).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}

export default function Home() {
  const router = useRouter();
  const { slots, setSlot } = useSlots();

  return (
    <SafeAreaView style={common.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Binny</Text>
        {slots.map((id, i) => {
          const s = getSchedule(id);
          if (!s) {
            return (
              <TouchableOpacity
                key={i}
                style={[styles.slot, styles.empty]}
                onPress={() => router.push({ pathname: '/add', params: { slot: String(i) } })}
              >
                <Ionicons name="add" size={22} color="#9E9E9E" />
                <Text style={styles.addText}>Add</Text>
              </TouchableOpacity>
            );
          }
          const next = nextPickup(s);
          return (
            <TouchableOpacity
              key={i}
              style={styles.slot}
              onLongPress={() =>
                Alert.alert('Remove this schedule?', undefined, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Remove', style: 'destructive', onPress: () => setSlot(i, null) },
                ])
              }
            >
              <Text style={styles.kind}>{s.kind === 'garbage' ? 'Garbage' : 'Recycling'}</Text>
              <Text style={styles.zone}>{s.city} · {s.zone}</Text>
              <Text style={styles.next}>{next ? `Next pickup ${formatDay(next)}` : 'No upcoming pickups'}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12 },
  title: { fontSize: 32, fontWeight: '700', color: '#000', marginBottom: 8 },
  slot: { minHeight: 88, borderRadius: 16, backgroundColor: '#F5F5F5', padding: 16, justifyContent: 'center' },
  empty: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E5E5E5', borderStyle: 'dashed' },
  addText: { fontSize: 16, color: '#9E9E9E', fontWeight: '500' },
  kind: { fontSize: 18, fontWeight: '600', color: '#000' },
  zone: { fontSize: 14, color: '#555', marginTop: 2 },
  next: { fontSize: 14, color: '#000', marginTop: 8 },
});
