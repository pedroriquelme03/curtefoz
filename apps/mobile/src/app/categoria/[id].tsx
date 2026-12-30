import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCatalog } from '@/catalog';
import { CatalogStatus, Chip, Empty, ItemCard } from '@/components/ui';
import { gutter } from '@/theme';

export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { byCategory, getCategory, status } = useCatalog();
  const [picked, setPicked] = useState<string[]>([]);
  const category = getCategory(id);
  if (status !== 'ready') return <CatalogStatus />;
  if (!category) return <Empty icon="magnify" title="Categoria não encontrada" text="Volte e escolha outra categoria." />;

  const all = byCategory(category.id);
  // Vários filtros valem juntos (água e esgoto). Só aparecem os que ainda têm resultado.
  const items = all.filter((i) => picked.every((t) => i.tags.includes(t)));
  const tags = [...new Set(all.flatMap((i) => i.tags))].filter((t) => items.some((i) => i.tags.includes(t)));
  const toggle = (t: string) => setPicked((old) => (old.includes(t) ? old.filter((x) => x !== t) : [...old, t]));

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: category.title }} />
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label="Todos" active={!picked.length} onPress={() => setPicked([])} />
          {tags.map((t) => <Chip key={t} label={t} active={picked.includes(t)} onPress={() => toggle(t)} />)}
        </ScrollView>
      </View>
      <FlatList data={items} keyExtractor={(i) => i.id}
        renderItem={({ item }) => <ItemCard item={item} />}
        ListEmptyComponent={<Empty icon="magnify" title="Nada por aqui ainda" text="Em breve teremos cadastros nesta categoria." />}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { paddingHorizontal: gutter, paddingVertical: 12, gap: 8 },
  list: { paddingHorizontal: gutter, gap: 20 },
});
