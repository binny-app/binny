import { useState } from 'react';
import { MagnifyingGlass } from '../src/components/icons';
import { FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { TopBar } from '../src/components/ui';
import { AREAS } from '../src/data/areas';
import { useTheme } from '../src/theme';

export default function Areas() {
  const t = useTheme();
  const router = useRouter();
  const [q, setQ] = useState('');

  const needle = q.trim().toLowerCase();
  const list = AREAS.filter((a) => !needle || `${a.name} ${a.region}`.toLowerCase().includes(needle));

  return (
    <View style={[styles.flex, { backgroundColor: t.bg }]}>
      <TopBar onBack={() => router.back()} backIcon="close" />
      <FlatList
        data={list}
        keyExtractor={(a) => a.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <>
            <Text style={[styles.title, { color: t.text }]}>Available areas</Text>
            <Text style={[styles.sub, { color: t.textSecondary }]}>
              In these areas Binny follows the city's pickup calendar and reminds you automatically.
            </Text>
            <View style={[styles.search, { backgroundColor: t.surface }]}>
              <MagnifyingGlass size={19} weight="bold" color={t.textSecondary} />
              <TextInput
                value={q}
                onChangeText={setQ}
                placeholder="Search for your area"
                placeholderTextColor={t.textTertiary}
                style={[styles.searchText, { color: t.text }]}
                autoCorrect={false}
                clearButtonMode="while-editing"
              />
            </View>
          </>
        }
        renderItem={({ item }) => (
          <View style={[styles.row, { backgroundColor: t.surface }]}>
            <Text style={[styles.name, { color: t.text }]}>{item.name}, {item.region}</Text>
            <Text style={[styles.meta, { color: t.textSecondary }]}>{item.services}</Text>
          </View>
        )}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: t.textSecondary }]}>No areas match “{q.trim()}” yet.</Text>
        }
        ListFooterComponent={
          <Text style={[styles.footer, { color: t.textTertiary }]}>
            Not on the list? Binny still works: pick Self haul / Contractor and set your own pickup day.
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 24, paddingBottom: 40 },
  title: { fontSize: 30, fontWeight: '800', letterSpacing: -0.5, marginTop: 6 },
  sub: { fontSize: 15, lineHeight: 21, marginTop: 8 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 18, paddingHorizontal: 16, height: 52, marginTop: 20, marginBottom: 10 },
  searchText: { flex: 1, fontSize: 17, fontWeight: '500' },
  row: { borderRadius: 18, paddingHorizontal: 18, paddingVertical: 16, marginTop: 8 },
  name: { fontSize: 18, fontWeight: '600' },
  meta: { fontSize: 14, marginTop: 3 },
  empty: { fontSize: 15, marginTop: 20, textAlign: 'center' },
  footer: { fontSize: 13, lineHeight: 18, marginTop: 24, textAlign: 'center' },
});
