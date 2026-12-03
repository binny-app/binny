import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { SCHEDULES } from '../src/data/schedules';
import { useSlots } from '../src/store/useSlots';
import { ensurePermission } from '../src/services/reminders';
import { common } from '../src/styles/common';
import { KIND_EMOJI, KIND_LABEL, type BinKind } from '../src/types';

const KINDS: BinKind[] = ['garbage', 'recycling'];

export default function AddBin() {
  const router = useRouter();
  const { slot } = useLocalSearchParams<{ slot: string }>();
  const slotIndex = Number(slot);
  const { slots, setSlot } = useSlots();
  const current = slots[slotIndex] ?? null;

  const [kind, setKind] = useState<BinKind | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  async function handleSave() {
    if (!selected) return;
    setSlot(slotIndex, selected);
    await ensurePermission();
    router.back();
  }

  return (
    <SafeAreaView style={common.safe} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <View style={common.header}>
        <TouchableOpacity onPress={() => (kind ? (setKind(null), setSelected(null)) : router.back())} hitSlop={12}>
          <Ionicons name={kind ? 'arrow-back' : 'close'} size={22} color="#000" />
        </TouchableOpacity>
        <Text style={common.headerTitle}>Add a Bin</Text>
        <View style={{ width: 22 }} />
      </View>

      {!kind ? (
        <View style={styles.stepBody}>
          <Text style={styles.stepHeading}>Choose bin</Text>
          <Text style={styles.stepSub}>Cranbrook</Text>
          <View style={{ gap: 10 }}>
            {KINDS.map((k) => (
              <TouchableOpacity key={k} style={common.optionRow} onPress={() => setKind(k)} activeOpacity={0.7}>
                <Text style={common.optionEmoji}>{KIND_EMOJI[k]}</Text>
                <Text style={common.optionLabel}>{KIND_LABEL[k]}</Text>
                <Ionicons name="chevron-forward" size={18} color="#C7C7CC" />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ) : (
        <View style={styles.stepBody}>
          <Text style={styles.stepHeading}>Choose your zone</Text>
          <Text style={styles.stepSub}>{KIND_LABEL[kind]} · Cranbrook</Text>
          <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
            <View style={{ gap: 10, paddingBottom: 16 }}>
              {SCHEDULES.filter((s) => s.kind === kind).map((s) => {
                const taken = slots.includes(s.id) && s.id !== current;
                const active = selected === s.id;
                return (
                  <TouchableOpacity
                    key={s.id}
                    style={[common.optionRow, active && common.optionRowActive, taken && styles.taken]}
                    onPress={() => setSelected(s.id)}
                    disabled={taken}
                    activeOpacity={0.7}
                  >
                    <Text style={[common.optionLabel, active && common.optionLabelActive]}>{s.zone}</Text>
                    {taken && <Text style={styles.takenText}>Added</Text>}
                    {active && <Ionicons name="checkmark" size={18} color="#000" />}
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
          <View style={styles.stepButtons}>
            <TouchableOpacity
              style={[common.btn, !selected && common.btnDisabled]}
              onPress={handleSave}
              disabled={!selected}
              activeOpacity={0.8}
            >
              <Text style={common.btnText}>Save Bin</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  stepBody: { flex: 1, paddingHorizontal: 20, paddingTop: 24 },
  stepHeading: { fontSize: 18, fontWeight: '600', color: '#000', marginBottom: 4 },
  stepSub: { fontSize: 14, color: '#9E9E9E', marginBottom: 20 },
  stepButtons: { paddingTop: 16, paddingBottom: 8, gap: 12 },
  taken: { opacity: 0.4 },
  takenText: { fontSize: 13, color: '#9E9E9E' },
});
