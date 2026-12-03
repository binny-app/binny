import { ActionSheetIOS, Alert, Platform, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import { PixelBin } from '../src/components/PixelBin';
import { useSlots } from '../src/store/useSlots';
import { getSchedule, nextPickup, parseISODate, toISODate } from '../src/data/schedules';
import type { Schedule } from '../src/types';
import { KIND_EMOJI, KIND_LABEL, SLOT_COUNT } from '../src/types';

// ─── Fixed layout constants (same as Nudge's home) ───────────────────────────
const H_PAD = 24;
const COL_GAP = 12;
const ROW_GAP = 10;
const HEADER_H = 116;
const GRID_MT = 16;
// ─────────────────────────────────────────────────────────────────────────────

/** "Today", "Tomorrow", or "Fri, Dec 4". */
function dayLabel(iso: string): string {
  const today = new Date();
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  if (iso === toISODate(today)) return 'Today';
  if (iso === toISODate(tomorrow)) return 'Tomorrow';
  return parseISODate(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

function EmptyCard({ onPress, w, h }: { onPress: () => void; w: number; h: number }) {
  return (
    <TouchableOpacity style={[styles.card, { width: w, height: h }]} onPress={onPress} activeOpacity={0.7}>
      <Text style={styles.emptyPlus}>+</Text>
      <Text style={styles.emptyLabel}>Add a bin</Text>
    </TouchableOpacity>
  );
}

function FilledCard({ schedule, onPress, onLongPress, w, h }: {
  schedule: Schedule; onPress: () => void; onLongPress: () => void; w: number; h: number;
}) {
  const next = nextPickup(schedule);
  return (
    <TouchableOpacity
      style={[styles.card, styles.cardFilled, { width: w, height: h }]}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.75}
    >
      <Text style={styles.filledEmoji}>{KIND_EMOJI[schedule.kind]}</Text>
      <Text style={styles.filledType} numberOfLines={1}>{KIND_LABEL[schedule.kind]}</Text>
      <Text style={styles.filledSub} numberOfLines={1}>
        {schedule.zone} · {next ? dayLabel(next) : 'No dates'}
      </Text>
    </TouchableOpacity>
  );
}

export default function Home() {
  const { width: sw, height: sh } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { slots, removeSlot } = useSlots();

  // ── Responsive card dimensions (Nudge's formula, no tab bar) ───────────────
  const usable = sh - insets.top - insets.bottom;
  const gridH = usable - HEADER_H - GRID_MT;
  const rawCardH = (gridH - ROW_GAP * 2) / 3;
  const cardW = (sw - H_PAD * 2 - COL_GAP) / 2;
  const cardH = Math.max(72, Math.min(Math.floor(rawCardH), Math.floor(cardW * 0.86)));
  // ───────────────────────────────────────────────────────────────────────────

  const schedules = slots.map((id) => getSchedule(id));
  const filled = schedules.filter(Boolean) as Schedule[];

  // Soonest pickup across all bins, for the line under the wordmark.
  const soonest = filled
    .map((s) => ({ s, next: nextPickup(s) }))
    .filter((x): x is { s: Schedule; next: string } => !!x.next)
    .sort((a, b) => a.next.localeCompare(b.next))[0];

  function openAdd(slot: number) {
    router.push({ pathname: '/add', params: { slot: String(slot) } });
  }

  function handleLongPress(i: number, schedule: Schedule) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Cancel', 'Change Bin', 'Remove Bin'], destructiveButtonIndex: 2, cancelButtonIndex: 0 },
        (index) => {
          if (index === 1) openAdd(i);
          if (index === 2) removeSlot(i);
        }
      );
    } else {
      Alert.alert(KIND_LABEL[schedule.kind], schedule.zone, [
        { text: 'Change Bin', onPress: () => openAdd(i) },
        { text: 'Remove Bin', style: 'destructive', onPress: () => removeSlot(i) },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  }

  function renderSlot(i: number) {
    const s = schedules[i];
    return s
      ? <FilledCard key={i} schedule={s} onPress={() => handleLongPress(i, s)} onLongPress={() => handleLongPress(i, s)} w={cardW} h={cardH} />
      : <EmptyCard key={i} onPress={() => openAdd(filled.length)} w={cardW} h={cardH} />;
  }

  const counterText = filled.length === SLOT_COUNT
    ? 'All 6 set up · Long press any card to edit'
    : filled.length > 0
      ? `${filled.length} of 6 bins set up`
      : null;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <PixelBin pixelSize={5} />
        <Text style={styles.wordmark}>binny</Text>
        {!!soonest && (
          <Text style={styles.greet}>Next: {KIND_LABEL[soonest.s.kind]} · {dayLabel(soonest.next)}</Text>
        )}
      </View>

      <View style={[styles.grid, { paddingHorizontal: H_PAD, gap: ROW_GAP, marginTop: GRID_MT }]}>
        <View style={styles.row}>{renderSlot(0)}{renderSlot(1)}</View>
        <View style={styles.row}>{renderSlot(2)}{renderSlot(3)}</View>
        <View style={styles.row}>{renderSlot(4)}{renderSlot(5)}</View>
      </View>

      {!!counterText && (
        <View style={styles.counterWrap}>
          <Text style={styles.counterText}>{counterText}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFF' },
  header: { alignItems: 'center', paddingTop: 20, paddingBottom: 8, height: HEADER_H, justifyContent: 'center' },
  wordmark: { fontSize: 18, fontWeight: '600', color: '#000', letterSpacing: -0.3, marginTop: 6 },
  greet: { fontSize: 13, color: '#9E9E9E', marginTop: 4 },
  grid: {},
  row: { flexDirection: 'row', gap: COL_GAP },
  card: {
    borderWidth: 1,
    borderColor: '#CBCBCB',
    borderStyle: 'dashed',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardFilled: { borderStyle: 'solid', borderColor: '#F0F0F0' },
  emptyPlus: { fontSize: 22, color: '#C7C7CC', lineHeight: 26, marginBottom: 4 },
  emptyLabel: { fontSize: 12, color: '#C7C7CC' },
  filledEmoji: { fontSize: 28, marginBottom: 5 },
  filledType: { fontSize: 12, fontWeight: '500', color: '#000', textAlign: 'center', paddingHorizontal: 6 },
  filledSub: { fontSize: 11, color: '#9E9E9E', marginTop: 2, textAlign: 'center' },
  counterWrap: { marginHorizontal: H_PAD, marginTop: 14, alignItems: 'center' },
  counterText: { fontSize: 12, color: '#C7C7CC' },
});
