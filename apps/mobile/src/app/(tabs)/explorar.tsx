import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCatalog } from '@/catalog';
import { CatalogStatus, Chip, Empty, ItemCard } from '@/components/ui';
import type { CategoryId } from '@/data';
import { colors, fonts, gutter, radius } from '@/theme';

export default function Explore() {
  const insets = useSafeAreaInsets();
  const { q, t } = useLocalSearchParams<{ q?: string; t?: string }>();
  const { categories, search, status } = useCatalog();
  const [query, setQuery] = useState(q ?? '');
  const [category, setCategory] = useState<CategoryId>();

  // `t` muda a cada busca feita na home, mesmo que o texto seja igual.
  useEffect(() => {
    if (t === undefined) return;
    setQuery(q ?? '');
    setCategory(undefined);
  }, [q, t]);

  const results = search(query).filter((i) => !category || i.category === category);

  return (
    <View style={{ flex: 1, paddingTop: insets.top + 16 }}>
      <Text style={styles.title} accessibilityRole="header">Explorar</Text>
      <View style={styles.search}>
        <MaterialCommunityIcons name="magnify" size={22} color={colors.green} />
        <TextInput value={query} onChangeText={setQuery} placeholder="Lugar, comida, motorista…" clearButtonMode="while-editing"
          placeholderTextColor={colors.muted} accessibilityLabel="Buscar" returnKeyType="search" style={styles.input} />
      </View>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.chips}>
          <Chip label="Tudo" active={!category} onPress={() => setCategory(undefined)} />
          {categories.map((c) => <Chip key={c.id} label={c.label} active={category === c.id} onPress={() => setCategory(c.id)} />)}
        </ScrollView>
      </View>
      <FlatList data={results} keyExtractor={(i) => i.id} renderItem={({ item }) => <ItemCard item={item} />}
        contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled"
        ListEmptyComponent={status !== 'ready' ? <CatalogStatus /> : <Empty icon="magnify" title="Nada encontrado" text="Tente outra palavra ou escolha “Tudo” nos filtros." />} />
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.title, fontSize: 28, color: colors.ink, paddingHorizontal: gutter },
  search: { height: 52, marginHorizontal: gutter, marginTop: 10, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.pill, backgroundColor: colors.surface },
  input: { flex: 1, minWidth: 0, height: '100%', fontFamily: fonts.body, fontSize: 15, color: colors.ink },
  chips: { paddingHorizontal: gutter, paddingVertical: 14, gap: 8 },
  list: { paddingHorizontal: gutter, paddingBottom: 32, gap: 20 },
});
