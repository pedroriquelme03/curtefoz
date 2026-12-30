import { FlatList, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Empty, ItemCard } from '@/components/ui';
import { getItem, type Item } from '@/data';
import { useFavorites } from '@/favorites';
import { colors, fonts, gutter } from '@/theme';

export default function Favorites() {
  const insets = useSafeAreaInsets();
  const { ids } = useFavorites();
  const saved = ids.map(getItem).filter((i): i is Item => !!i);
  return (
    <FlatList data={saved} keyExtractor={(i) => i.id} renderItem={({ item }) => <ItemCard item={item} />}
      contentContainerStyle={[styles.list, { paddingTop: insets.top + 16 }]}
      ListHeaderComponent={<Text style={styles.title} accessibilityRole="header">Favoritos</Text>}
      ListEmptyComponent={<Empty icon="heart-outline" title="Nada salvo ainda" text="Toque no coração de um lugar para montar o seu roteiro." />} />
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.title, fontSize: 28, color: colors.ink },
  list: { paddingHorizontal: gutter, paddingBottom: 32, gap: 20 },
});
