import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SCHEDULES } from '../src/data/schedules';
import { useSlots } from '../src/store/useSlots';
import { ensurePermission } from '../src/services/reminders';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { common } from '../src/styles/common';

export default function AddSchedule() {
  const router = useRouter();
  const { slot } = useLocalSearchParams<{ slot: string }>();
  const setSlot = useSlots((s) => s.setSlot);

  async function pick(id: string) {
    setSlot(Number(slot), id);
    await ensurePermission();
    router.back();
  }

  return (
    <SafeAreaView style={common.safe}>
      <ScreenHeader title="Add schedule" icon="close" onBack={() => router.back()} />
      <FlatList
        data={SCHEDULES}
        keyExtractor={(s) => s.id}
        contentContainerStyle={{ padding: 20 }}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        ListEmptyComponent={<Text style={styles.empty}>No schedules yet.</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row} onPress={() => pick(item.id)}>
            <Text style={styles.kind}>{item.kind === 'garbage' ? 'Garbage' : 'Recycling'}</Text>
            <Text style={styles.zone}>{item.city} · {item.zone}</Text>
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  row: { padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#E5E5E5' },
  kind: { fontSize: 16, fontWeight: '600', color: '#000' },
  zone: { fontSize: 14, color: '#555', marginTop: 2 },
  empty: { textAlign: 'center', color: '#9E9E9E', marginTop: 40 },
});
