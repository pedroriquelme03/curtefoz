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
  const [tag, setTag] = useState<string>();
  const category = getCategory(id);
  if (status !== 'ready') return <CatalogStatus />;
  if (!category) return <Empty icon="magnify" title="Categoria não encontrada" text="Volte e escolha outra categoria." />;

  const all = byCategory(category.id);
  const tags = [...new Set(all.flatMap((i) => i.tags))];

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: category.title }} />
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label="Todos" active={!tag} onPress={() => setTag(undefined)} />
          {tags.map((t) => <Chip key={t} label={t} active={tag === t} onPress={() => setTag(t)} />)}
        </ScrollView>
      </View>
      <FlatList data={tag ? all.filter((i) => i.tags.includes(tag)) : all} keyExtractor={(i) => i.id}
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
