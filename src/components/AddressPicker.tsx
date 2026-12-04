import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { fullAddress, lookupZones, searchAddresses, type AddressHit, type ZoneResult } from '../services/cranbrook';
import { useTheme } from '../theme';

export type Service = 'automatic' | 'selfhaul';

export interface AddressChoice {
  address: string;
  zones: ZoneResult;
  /** What the map says, possibly overridden by the user via "Not right?". */
  service: Service;
}

/**
 * Type an address, pick it from the list, and see whether it's on city pickup
 * (Automatic, with its zones) or Self haul / Contractor.
 */
export function AddressPicker({ value, onChange }: {
  value: AddressChoice | null;
  onChange: (c: AddressChoice | null) => void;
}) {
  const t = useTheme();
  const [text, setText] = useState(value?.address ?? '');
  const [hits, setHits] = useState<AddressHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [looking, setLooking] = useState(false);
  const [error, setError] = useState('');
  const seq = useRef(0);
  /** Text we set ourselves after a pick: don't search it again. */
  const picked = useRef<string | null>(value?.address ?? null);

  // Debounced search while typing (not after an address has been chosen).
  useEffect(() => {
    if (picked.current !== null && text === picked.current) { setHits([]); return; }
    const q = text.trim();
    if (q.length < 3) { setHits([]); setError(''); return; }
    const mine = ++seq.current;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const r = await searchAddresses(q);
        if (mine !== seq.current) return;
        setHits(r);
        setError(r.length ? '' : 'No Cranbrook address matches that yet. Keep typing, or try just the street.');
      } catch {
        if (mine === seq.current) setError("Couldn't reach the city's map. Check your connection.");
      } finally {
        if (mine === seq.current) setSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [text]);

  async function choose(hit: AddressHit) {
    Haptics.selectionAsync();
    Keyboard.dismiss();
    const full = fullAddress(hit);
    seq.current++; // drop any search still in flight
    picked.current = full;
    setText(full);
    setHits([]);
    setSearching(false);
    setLooking(true);
    setError('');
    try {
      const zones = await lookupZones(hit);
      const onPickup = !!(zones.garbageId || zones.recyclingId);
      onChange({ address: full, zones, service: onPickup ? 'automatic' : 'selfhaul' });
    } catch {
      setError("Couldn't reach the city's map. Check your connection.");
      onChange(null);
    } finally {
      setLooking(false);
    }
  }

  function edit(v: string) {
    picked.current = null;
    setText(v);
    if (value) onChange(null);
  }

  function override() {
    if (!value) return;
    const canAuto = !!(value.zones.garbageId || value.zones.recyclingId);
    if (value.service === 'automatic') onChange({ ...value, service: 'selfhaul' });
    else if (canAuto) onChange({ ...value, service: 'automatic' });
  }

  const canAuto = !!(value && (value.zones.garbageId || value.zones.recyclingId));

  return (
    <View style={{ marginTop: 22 }}>
      <View style={[styles.input, { backgroundColor: t.surface }]}>
        <Ionicons name="search" size={18} color={t.textSecondary} />
        <TextInput
          value={text}
          onChangeText={edit}
          placeholder="Start typing your address"
          placeholderTextColor={t.textTertiary}
          style={[styles.inputText, { color: t.text }]}
          autoCorrect={false}
          autoCapitalize="words"
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
        {(searching || looking) && <ActivityIndicator size="small" color={t.textSecondary} />}
      </View>

      {hits.length > 0 && (
        <View style={[styles.list, { backgroundColor: t.surface }]}>
          {hits.map((h, i) => (
            <TouchableOpacity
              key={`${h.label}-${i}`}
              onPress={() => choose(h)}
              activeOpacity={0.7}
              style={[styles.hit, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.separator }]}
            >
              <Ionicons name="location-outline" size={18} color={t.textSecondary} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.hitText, { color: t.text }]}>{h.label}</Text>
                <Text style={[styles.hitSub, { color: t.textSecondary }]}>{h.locality}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {!!error && <Text style={[styles.error, { color: t.textSecondary }]}>{error}</Text>}

      {value && (
        <View style={[styles.result, { backgroundColor: t.surface }]}>
          {value.service === 'automatic' ? (
            <>
              <View style={[styles.badge, { backgroundColor: t.accentSoft }]}>
                <View style={[styles.badgeDot, { backgroundColor: t.accent }]} />
                <Text style={[styles.badgeText, { color: t.accent }]}>Automatic</Text>
              </View>
              <Text style={[styles.resultLine, { color: t.text }]}>
                🗑️  Garbage {value.zones.garbageZone ?? '—'}
              </Text>
              <Text style={[styles.resultLine, { color: t.text }]}>
                ♻️  Recycling {value.zones.recyclingZone ?? '—'}
              </Text>
              <Text style={[styles.resultSub, { color: t.textSecondary }]}>
                We'll follow the city's calendar for you.
              </Text>
            </>
          ) : (
            <>
              <View style={[styles.badge, { backgroundColor: t.pill }]}>
                <Text style={[styles.badgeText, { color: t.text }]}>Self haul / Contractor</Text>
              </View>
              <Text style={[styles.resultSub, { color: t.textSecondary }]}>
                {canAuto
                  ? "You've chosen your own pickup instead of the city's."
                  : "This address isn't on city pickup. Next, tell us your own pickup day."}
              </Text>
            </>
          )}
          {(value.service === 'automatic' || canAuto) && (
            <TouchableOpacity onPress={override} hitSlop={8} style={{ marginTop: 10 }}>
              <Text style={[styles.link, { color: t.link }]}>
                {value.service === 'automatic' ? 'Not right? I use self haul or a contractor' : 'Use city pickup instead'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  input: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 18, paddingHorizontal: 16, height: 56 },
  inputText: { flex: 1, fontSize: 17, fontWeight: '500' },
  list: { borderRadius: 18, marginTop: 8, overflow: 'hidden' },
  hit: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  hitText: { fontSize: 16, fontWeight: '600' },
  hitSub: { fontSize: 13, marginTop: 2 },
  error: { fontSize: 14, marginTop: 10 },
  result: { borderRadius: 18, padding: 16, marginTop: 10 },
  badge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, marginBottom: 10 },
  badgeDot: { width: 7, height: 7, borderRadius: 3.5 },
  badgeText: { fontSize: 14, fontWeight: '600' },
  resultLine: { fontSize: 17, fontWeight: '600', marginTop: 2 },
  resultSub: { fontSize: 14, marginTop: 6, lineHeight: 19 },
  link: { fontSize: 15, fontWeight: '500', textDecorationLine: 'underline' },
});
