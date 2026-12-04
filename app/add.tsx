import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { BigButton, InlineIcon, Pill, PillGroup, StepScreen } from '../src/components/ui';
import { getSchedule, SCHEDULES } from '../src/data/schedules';
import { useSlots } from '../src/store/useSlots';
import { ensurePermission } from '../src/services/reminders';
import { useTheme } from '../src/theme';
import { KIND_LABEL, type BinKind } from '../src/types';

const KINDS: BinKind[] = ['garbage', 'recycling'];

export default function AddBin() {
  const t = useTheme();
  const router = useRouter();
  const { slot } = useLocalSearchParams<{ slot: string }>();
  const slotIndex = Number(slot);
  const { slots, setSlot } = useSlots();
  const current = getSchedule(slots[slotIndex] ?? null);

  const [kind, setKind] = useState<BinKind | null>(current?.kind ?? null);
  const [selected, setSelected] = useState<string | null>(current?.id ?? null);

  async function save() {
    if (!selected) return;
    setSlot(slotIndex, selected);
    await ensurePermission();
    router.back();
  }

  return (
    <>
      <StatusBar style={t.dark ? "light" : "dark"} />
      <StepScreen
        onBack={() => router.back()}
        step="Cranbrook"
        title={current
          ? <Text>Change your <InlineIcon name={current.kind === 'garbage' ? 'trash-outline' : 'sync-outline'} /> zone</Text>
          : <Text>Add a <InlineIcon name="trash-outline" /> bin</Text>}
        button={<BigButton label={current ? 'Save' : 'Add bin'} onPress={save} disabled={!selected} />}
      >
        {!current && (
          <PillGroup>
            {KINDS.map((k) => (
              <Pill key={k} label={KIND_LABEL[k]} selected={kind === k} onPress={() => { setKind(k); setSelected(null); }} />
            ))}
          </PillGroup>
        )}
        {kind && (
          <>
            <Text style={[styles.sub, { color: t.textSecondary }]}>Which zone?</Text>
            <PillGroup>
              {SCHEDULES.filter((s) => s.kind === kind).map((s) => {
                const taken = slots.includes(s.id) && s.id !== current?.id;
                return (
                  <Pill
                    key={s.id}
                    label={kind === 'recycling' ? s.zone.replace('Zone ', '') : s.zone}
                    selected={selected === s.id}
                    disabled={taken}
                    onPress={() => setSelected(s.id)}
                  />
                );
              })}
            </PillGroup>
          </>
        )}
      </StepScreen>
    </>
  );
}

const styles = StyleSheet.create({
  sub: { fontSize: 16, fontWeight: '600', marginTop: 28, marginBottom: -12 },
});
