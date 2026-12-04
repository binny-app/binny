import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionSheetIOS,
  Alert,
  AppState,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Redirect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft, Bell, CalendarDots, Nut, Plus } from '../src/components/icons';
import { RecycleSolid, TrashCanSolid } from '../src/components/BinIcons';
import { SymbolView } from 'expo-symbols';
import { DottedLine } from '../src/components/DottedLine';
import { buildDay, type DayItem } from '../src/data/day';
import { RollingText } from '../src/components/RollingText';
import * as Haptics from 'expo-haptics';
import { Gesture, GestureDetector, ScrollView } from 'react-native-gesture-handler';
import Animated, { Easing, SlideInLeft, SlideInRight, SlideOutLeft, SlideOutRight, ZoomIn, ZoomOut } from 'react-native-reanimated';
import { useSlots } from '../src/store/useSlots';
import { useSettings } from '../src/store/useSettings';
import { getSchedule, nextPickup, parseISODate, toISODate } from '../src/data/schedules';
import { useTheme } from '../src/theme';
import type { Schedule } from '../src/types';
import { binLabel, CUSTOM_ID } from '../src/data/custom';

const H_PAD = 24;
/** Joi's moon purple. */
const MOON_PURPLE = '#6532FB';
const PAGE_MS = 320;
const PAGE_EASE = Easing.out(Easing.cubic);
const WEEKS_BACK = 2;
const WEEKS_AHEAD = 26;
const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

function addDays(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

export default function Home() {
  const onboarded = useSettings((s) => s.onboarded);
  if (!onboarded) return <Redirect href="/onboarding" />;
  return <Today />;
}

function Today() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { slots, removeSlot } = useSlots();
  const custom = useSlots((st) => st.custom);
  const overrides = useSettings((st) => st.overrides);

  // "Today" follows the phone's date, including when the app was left open overnight.
  const [todayISO, setTodayISO] = useState(() => toISODate(new Date()));
  const [selected, setSelected] = useState(todayISO);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      const now = toISODate(new Date());
      setTodayISO((prev) => {
        if (prev !== now) setSelected((cur) => (cur === prev ? now : cur));
        return now;
      });
    });
    return () => sub.remove();
  }, []);
  const [dir, setDir] = useState<1 | -1>(1);
  const weekListRef = useRef<FlatList<Date>>(null);

  // Weeks start on Sunday.
  const weeks = useMemo(() => {
    const now = new Date();
    const sunday = addDays(now, -now.getDay());
    return Array.from({ length: WEEKS_BACK + WEEKS_AHEAD }, (_, i) => addDays(sunday, (i - WEEKS_BACK) * 7));
  }, [todayISO]);

  const bins = slots
    .map((id, slot) => ({ slot, schedule: getSchedule(id) }))
    .filter((b): b is { slot: number; schedule: Schedule } => !!b.schedule);

  // date -> bins collected that day
  const byDate = useMemo(() => {
    const map = new Map<string, { slot: number; schedule: Schedule }[]>();
    for (const b of bins) for (const d of b.schedule.dates) map.set(d, [...(map.get(d) ?? []), b]);
    return map;
  }, [slots, custom]);

  const sel = parseISODate(selected);
  const reminder = useSettings((st) => st.reminder);
  const remindersOn = useSettings((st) => st.remindersOn);
  const now = new Date();
  const dayItems = buildDay({
    day: selected,
    today: todayISO,
    nowMinutes: now.getHours() * 60 + now.getMinutes(),
    schedules: bins.map((b) => b.schedule),
    reminder,
    remindersOn,
    overrides,
  });

  function select(iso: string) {
    if (iso === selected) return;
    Haptics.selectionAsync();
    setDir(iso > selected ? 1 : -1);
    setSelected(iso);
    const d = parseISODate(iso);
    const idx = weeks.findIndex((w) => d >= w && d < addDays(w, 7));
    if (idx >= 0) weekListRef.current?.scrollToIndex({ index: idx, animated: true });
  }

  // Swipe the day's content left/right to move a day at a time (within the week strip's range).
  const first = toISODate(weeks[0]);
  const last = toISODate(addDays(weeks[weeks.length - 1], 6));
  function step(n: 1 | -1) {
    const next = toISODate(addDays(parseISODate(selected), n));
    if (next >= first && next <= last) select(next);
  }
  const swipe = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-20, 20])
    .failOffsetY([-15, 15])
    .onEnd((e) => {
      if (e.translationX < -50 || e.velocityX < -600) step(1);
      else if (e.translationX > 50 || e.velocityX > 600) step(-1);
    });

  function addBin() {
    if (slots.indexOf(null) === -1) {
      Alert.alert('All 6 bins added', 'Remove one in Settings to add another.');
      return;
    }
    router.push('/add');
  }

  function binActions(slot: number, s: Schedule) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { title: `${binLabel(s)} · ${s.zone}`, options: ['Cancel', 'Remove bin'], destructiveButtonIndex: 1, cancelButtonIndex: 0 },
        (i) => { if (i === 1) removeSlot(slot); }
      );
    } else {
      Alert.alert(binLabel(s), s.zone, [
        { text: 'Remove bin', style: 'destructive', onPress: () => removeSlot(slot) },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  }

  const cellW = (width - H_PAD * 2) / 7;

  return (
    <View style={[styles.flex, { backgroundColor: t.bg, paddingTop: insets.top }]}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />

      {/* Big date */}
      <TouchableOpacity style={styles.dateRow} activeOpacity={0.8} onPress={() => select(todayISO)}>
        <View style={styles.bigDateWrap}>
          <RollingText text={String(sel.getDate()).padStart(2, '0')} style={[styles.bigDate, { color: t.text }]} distance={40} />
          {selected === todayISO && (
            <Animated.View entering={ZoomIn.duration(260)} exiting={ZoomOut.duration(200)} style={[styles.dot, { backgroundColor: t.danger }]} />
          )}
        </View>
        <View style={styles.dateRight}>
          <RollingText text={sel.toLocaleDateString(undefined, { weekday: 'long' })} style={[styles.weekday, { color: t.textSecondary }]} />
          <View style={{ marginTop: 2 }}>
            <RollingText
              text={`${sel.toLocaleDateString(undefined, { month: 'long' })} ${String(sel.getDate()).padStart(2, '0')}`}
              style={[styles.monthDay, { color: t.textTertiary }]}
            />
          </View>
        </View>
      </TouchableOpacity>

      {/* Week strip */}
      <FlatList
        ref={weekListRef}
        data={weeks}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={WEEKS_BACK}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        keyExtractor={(w) => toISODate(w)}
        style={styles.strip}
        renderItem={({ item: sunday }) => (
          <View style={[styles.week, { width, paddingHorizontal: H_PAD }]}>
            {Array.from({ length: 7 }, (_, i) => {
              const d = addDays(sunday, i);
              const iso = toISODate(d);
              const isSel = iso === selected;
              const kinds = [...new Set((byDate.get(iso) ?? []).map((b) => b.schedule.kind))];
              return (
                <TouchableOpacity
                  key={iso}
                  onPress={() => select(iso)}
                  activeOpacity={0.7}
                  style={[styles.dayCell, { width: cellW }, isSel && { backgroundColor: t.surface }]}
                >
                  <View style={styles.marks}>
                    {kinds.map((k) => (
                      <View key={k} style={[styles.mark, { backgroundColor: k === 'garbage' ? t.garbage : t.recycling }]} />
                    ))}
                    {iso === todayISO && <View style={[styles.mark, { backgroundColor: t.danger }]} />}
                  </View>
                  <Text style={[styles.dayNum, { color: isSel ? t.text : iso < todayISO ? t.textTertiary : t.textSecondary }]}>
                    {d.getDate()}
                  </Text>
                  <Text style={[styles.dayName, { color: isSel ? t.danger : t.textTertiary }]}>{WEEKDAYS[i]}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      />

      {/* That day's bins */}
      <GestureDetector gesture={swipe}>
      <View style={styles.dayClip}>
      <Animated.View
        key={selected}
        entering={(dir === 1 ? SlideInRight : SlideInLeft).duration(PAGE_MS).easing(PAGE_EASE)}
        exiting={(dir === 1 ? SlideOutLeft : SlideOutRight).duration(PAGE_MS).easing(PAGE_EASE)}
        style={styles.dayPage}
      >
      <ScrollView contentContainerStyle={{ paddingHorizontal: H_PAD, paddingBottom: 140 }}>
        {bins.length === 0 ? (
          <View style={styles.empty}>
            <Text style={[styles.emptyTitle, { color: t.text }]}>No bins yet</Text>
            <Text style={[styles.emptySub, { color: t.textSecondary }]}>Tap + to add your address.</Text>
          </View>
        ) : dayItems.length > 0 ? (
          dayItems.map((item, i) => (
            <View key={item.key}>
              {i > 0 && <DottedLine color={t.separator} />}
              <TimelineRow
                icon={item.kind === 'headsup' ? 'bell' : item.schedule.kind}
                title={itemTitle(item)}
                right={item.right}
                done={selected < todayISO}
                onPress={item.pickup >= todayISO ? () => router.push({ pathname: '/pickup', params: { id: item.schedule.id, date: item.pickup } }) : undefined}
                onLongPress={() => {
                  const b = bins.find((x) => x.schedule.id === item.schedule.id);
                  if (b) binActions(b.slot, b.schedule);
                }}
              />
            </View>
          ))
        ) : (
          <>
            <TimelineRow icon="moon" title="No pickup" right="" done={selected < todayISO} />
            {/* Past days only show what happened; today and later also show what's next. */}
            {selected >= todayISO && bins
              .map(({ schedule }) => ({ schedule, next: nextPickup(schedule, addDays(sel, 1)) }))
              .filter((u): u is { schedule: Schedule; next: string } => !!u.next)
              .sort((a, b) => a.next.localeCompare(b.next))
              .map(({ schedule, next }) => (
                <View key={schedule.id}>
                  <DottedLine color={t.separator} />
                  <TimelineRow icon={schedule.kind} title={`Next ${binLabel(schedule).toLowerCase()}`} right={nextLabel(next, selected === todayISO)} onPress={() => select(next)} />
                </View>
              ))}
          </>
        )}
      </ScrollView>
      </Animated.View>
      </View>
      </GestureDetector>

      {/* Floating buttons */}
      <View style={[styles.dock, { bottom: insets.bottom + 10 }]}>
        <TouchableOpacity style={[styles.round, { backgroundColor: t.surface }]} onPress={() => router.push('/settings')} activeOpacity={0.8}>
          <View style={{ transform: [{ rotate: '90deg' }] }}>
            <Nut size={26} weight="fill" color={t.textSecondary} />
          </View>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.plus, { backgroundColor: t.surface }]} onPress={addBin} activeOpacity={0.8}>
          <Plus size={28} weight="bold" color={t.textSecondary} />
        </TouchableOpacity>
        {/* Calendar on today; once you've moved off today it becomes "back to today". */}
        <TouchableOpacity
          style={[styles.round, { backgroundColor: t.surface }]}
          onPress={() => (selected === todayISO ? router.push('/upcoming') : select(todayISO))}
          activeOpacity={0.8}
        >
          {selected === todayISO ? (
            <Animated.View key="cal" entering={ZoomIn.duration(220)}>
              <CalendarDots size={26} weight="bold" color={t.textSecondary} />
            </Animated.View>
          ) : (
            <Animated.View key="back" entering={ZoomIn.duration(220)}>
              <ArrowLeft size={26} weight="bold" color={t.textSecondary} />
            </Animated.View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

/**
 * Date for a "Next ..." row. Relative words ("Tomorrow", "Friday") only on
 * today's page; other days get a plain date so nothing reads as relative to them.
 */
function nextLabel(next: string, viewingToday: boolean): string {
  const d = parseISODate(next);
  const plain = d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  if (!viewingToday) return plain;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.round((d.getTime() - today.getTime()) / 86400000);
  if (days === 1) return 'Tomorrow';
  if (days > 1 && days < 7) return d.toLocaleDateString(undefined, { weekday: 'long' });
  return plain;
}

function itemTitle(item: DayItem): string {
  const label = binLabel(item.schedule);
  const isCustom = item.schedule.id === CUSTOM_ID;
  if (item.kind === 'pickup') return isCustom ? label : `${label} pickup`;
  if (item.kind === 'headsup') {
    const wd = parseISODate(item.pickup).toLocaleDateString(undefined, { weekday: 'long' });
    return `${label} day is ${wd}`;
  }
  if (isCustom) return label === 'Landfill day' ? 'Get ready for the landfill' : 'Put garbage out';
  return `Put ${label.toLowerCase()} out`;
}

/** Joi-style row: plain icon, title, grey time on the right; all grey on past days. */
function TimelineRow({ icon, title, right, done, onPress, onLongPress }: {
  icon: 'garbage' | 'recycling' | 'bell' | 'moon';
  title: string;
  right: string;
  done?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
}) {
  const t = useTheme();
  const muted = done ? t.textTertiary : undefined;
  const iconColor = muted ?? (icon === 'recycling' ? t.recycling : icon === 'moon' ? MOON_PURPLE : icon === 'garbage' ? t.garbage : t.text);
  return (
    <TouchableOpacity
      disabled={!onPress && !onLongPress}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={300}
      activeOpacity={0.6}
      style={styles.tRow}
    >
      <View style={styles.tIcon}>
        {icon === 'garbage' ? (
          <TrashCanSolid size={24} color={iconColor} />
        ) : icon === 'recycling' ? (
          <RecycleSolid size={24} color={iconColor} />
        ) : icon === 'moon' ? (
          <SymbolView name="moon.fill" size={24} tintColor={iconColor} type="monochrome" />
        ) : (
          <Bell size={26} weight="fill" color={iconColor} />
        )}
      </View>
      <Text style={[styles.tTitle, { color: muted ?? t.text }]} numberOfLines={1}>{title}</Text>
      {!!right && <Text style={[styles.tRight, { color: t.textTertiary }]}>{right}</Text>}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  tRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 20, paddingHorizontal: 4 },
  tIcon: { width: 40 },
  tTitle: { flex: 1, fontSize: 20, fontWeight: '600', marginRight: 10 },
  tRight: { fontSize: 18, fontWeight: '500', fontVariant: ['tabular-nums'] },
  quietTitle: { fontSize: 26, fontWeight: '700', letterSpacing: -0.4, marginTop: 6, paddingHorizontal: 6 },
  quietSub: { fontSize: 17, fontWeight: '500', marginTop: 6, paddingHorizontal: 6 },
  section: { fontSize: 13, fontWeight: '600', letterSpacing: 0.6, marginTop: 30, marginBottom: 2, paddingHorizontal: 6 },
  flex: { flex: 1 },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: H_PAD + 6,
    paddingTop: 36,
    paddingBottom: 18,
  },
  bigDateWrap: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bigDate: { fontSize: 76, fontWeight: '800', letterSpacing: -3, lineHeight: 84 },
  dot: { width: 24, height: 24, borderRadius: 12 },
  dateRight: { alignItems: 'flex-end' },
  weekday: { fontSize: 20, fontWeight: '600' },
  monthDay: { fontSize: 20, fontWeight: '600' },
  strip: { flexGrow: 0, marginBottom: 18 },
  week: { flexDirection: 'row' },
  dayClip: { flex: 1, overflow: 'hidden' },
  dayPage: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  dayCell: { alignItems: 'center', paddingVertical: 10, borderRadius: 16 },
  dayNum: { fontSize: 22, fontWeight: '600' },
  dayName: { fontSize: 11, fontWeight: '700', marginTop: 4, letterSpacing: 0.4 },
  marks: { flexDirection: 'row', gap: 3, height: 6, marginBottom: 6 },
  mark: { width: 6, height: 6, borderRadius: 3 },
  empty: { paddingTop: 40, alignItems: 'center' },
  emptyTitle: { fontSize: 18, fontWeight: '600' },
  emptySub: { fontSize: 15, marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 6 },
  icon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  iconEmoji: { fontSize: 17 },
  rowLabel: { flex: 1, fontSize: 19, fontWeight: '600' },
  rowRight: { fontSize: 17, fontWeight: '500' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  badgeDot: { width: 7, height: 7, borderRadius: 3.5 },
  badgeText: { fontSize: 15, fontWeight: '600' },
  dock: { position: 'absolute', left: 24, right: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  round: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  plus: { width: 100, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
});
