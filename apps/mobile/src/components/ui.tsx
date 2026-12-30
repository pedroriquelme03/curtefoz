import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useCatalog } from '@/catalog';
import type { IconName, Item } from '@/data';
import { useFavorites } from '@/favorites';
import { colors, fonts, gutter, radius } from '@/theme';

export const openItem = (id: string) => router.push({ pathname: '/item/[id]', params: { id } });
export const openCategory = (id: string) => router.push({ pathname: '/categoria/[id]', params: { id } });

/** Foto do cadastro ou, enquanto não houver foto, um fundo verde com o ícone da categoria. */
export function Cover({ item, style, iconSize = 44 }: { item: Item; style?: StyleProp<ViewStyle>; iconSize?: number }) {
  const { getCategory } = useCatalog();
  return (
    <View style={[styles.cover, style]}>
      {item.image ? (
        <Image source={item.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
      ) : (
        <LinearGradient colors={[colors.green, colors.greenDark]} style={[StyleSheet.absoluteFill, styles.center]}>
          <MaterialCommunityIcons name={getCategory(item.category)?.icon ?? 'map-marker'} size={iconSize} color="rgba(255,255,255,0.55)" />
        </LinearGradient>
      )}
    </View>
  );
}

export function FavoriteButton({ id, name }: { id: string; name: string }) {
  const { ids, toggle } = useFavorites();
  const on = ids.includes(id);
  return (
    <Pressable
      onPress={() => toggle(id)}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={on ? `Remover ${name} dos favoritos` : `Salvar ${name} nos favoritos`}
      style={styles.favorite}>
      <MaterialCommunityIcons name={on ? 'heart' : 'heart-outline'} size={20} color={on ? colors.accent : '#FFF'} />
    </Pressable>
  );
}

export function Rating({ value }: { value?: number | null }) {
  if (!value) return null;
  return (
    <View style={styles.rating} accessible accessibilityLabel={`Nota ${value.toFixed(1).replace('.', ',')}`}>
      <MaterialCommunityIcons name="star" size={15} color={colors.accent} />
      <Text style={styles.ratingText}>{value.toFixed(1).replace('.', ',')}</Text>
    </View>
  );
}

export function PlaceCard({ item, wide }: { item: Item; wide?: boolean }) {
  return (
    <View style={wide ? styles.wide : styles.place}>
      <Pressable onPress={() => openItem(item.id)} accessibilityRole="button" accessibilityLabel={item.name}
        style={({ pressed }) => pressed && styles.pressed}>
        <Cover item={item} style={{ height: wide ? 170 : 140, borderRadius: radius.md }} />
        <View style={styles.row}>
          <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
          <Rating value={item.rating} />
        </View>
        <Text style={styles.summary} numberOfLines={2}>{item.summary}</Text>
        {wide && item.tags.some((t) => serviceIcons[t]) && <View style={[styles.tags, { marginTop: 8 }]}>{item.tags.map((t) => <Tag key={t} label={t} />)}</View>}
      </Pressable>
      <View style={styles.cardFavorite}><FavoriteButton id={item.id} name={item.name} /></View>
    </View>
  );
}

const initials = (name: string) => name.split(' ').map((w) => w[0]).join('').slice(0, 2);

export function Avatar({ name, size = 52 }: { name: string; size?: number }) {
  return (
    <View style={[styles.avatar, { width: size, height: size }]}>
      <Text style={[styles.avatarText, { fontSize: size * 0.34 }]}>{initials(name)}</Text>
    </View>
  );
}

export function PersonCard({ item, wide }: { item: Item; wide?: boolean }) {
  return (
    <Pressable onPress={() => openItem(item.id)} accessibilityRole="button" accessibilityLabel={`${item.name}, ${item.summary}`}
      style={({ pressed }) => [styles.person, wide && { width: '100%' }, pressed && styles.pressed]}>
      <View style={styles.personTop}>
        <Avatar name={item.name} />
        <View style={{ flex: 1 }}>
          <View style={[styles.row, { marginTop: 0 }]}>
            <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
            <Rating value={item.rating} />
          </View>
          <Text style={styles.summary} numberOfLines={2}>{item.summary}</Text>
        </View>
      </View>
      <View style={styles.tags}>{item.tags.map((t) => <Tag key={t} label={t} />)}</View>
    </Pressable>
  );
}

export function ItemCard({ item }: { item: Item }) {
  const { getCategory } = useCatalog();
  return getCategory(item.category)?.person ? <PersonCard item={item} wide /> : <PlaceCard item={item} wide />;
}

/** Serviços de apoio a viajantes ganham ícone, para bater o olho e achar. */
const serviceIcons: Record<string, IconName> = {
  Água: 'water', Esgoto: 'pipe', Gás: 'gas-cylinder', Energia: 'power-plug', Banheiro: 'shower',
  Camping: 'tent', Estacionamento: 'parking', 'Wi-Fi': 'wifi',
};

export const Tag = ({ label }: { label: string }) => (
  <View style={styles.tag}>
    {serviceIcons[label] && <MaterialCommunityIcons name={serviceIcons[label]} size={14} color={colors.greenDark} />}
    <Text style={styles.tagText}>{label}</Text>
  </View>
);

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!active }}
      style={[styles.chip, active && { backgroundColor: colors.green, borderColor: colors.green }]}>
      <Text style={[styles.chipText, active && { color: '#FFF' }]}>{label}</Text>
    </Pressable>
  );
}

export function Section({ title, category }: { title: string; category: string }) {
  const { getCategory, byCategory } = useCatalog();
  const items = byCategory(category);
  if (!items.length) return null;
  const Card = getCategory(category)?.person ? PersonCard : PlaceCard;
  return (
    <View style={{ marginTop: 30 }}>
      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle} accessibilityRole="header">{title}</Text>
        <Pressable onPress={() => openCategory(category)} hitSlop={12} accessibilityRole="button" accessibilityLabel={`Ver todos: ${title}`}>
          <Text style={styles.link}>Ver todos</Text>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
        {items.map((i) => <Card key={i.id} item={i} />)}
      </ScrollView>
    </View>
  );
}

/** Mostrado no lugar do conteúdo enquanto o catálogo não chega. */
export function CatalogStatus() {
  const { status, retry } = useCatalog();
  if (status === 'loading') {
    return <ActivityIndicator size="large" color={colors.green} style={{ paddingVertical: 72 }} accessibilityLabel="Carregando" />;
  }
  return (
    <View>
      <Empty icon="wifi-off" title="Sem conexão" text="Não conseguimos carregar os lugares. Confira a internet e tente de novo." />
      <View style={{ alignSelf: 'center', marginTop: -48 }}><Chip label="Tentar de novo" active onPress={retry} /></View>
    </View>
  );
}

export function Empty({ icon, title, text }: { icon: 'heart-outline' | 'magnify' | 'wifi-off'; title: string; text: string }) {
  return (
    <View style={styles.empty}>
      <MaterialCommunityIcons name={icon} size={40} color={colors.green} />
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={[styles.summary, { textAlign: 'center' }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.75 },
  cover: { overflow: 'hidden', backgroundColor: colors.greenDark },
  favorite: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(7,71,45,0.72)', alignItems: 'center', justifyContent: 'center' },
  cardFavorite: { position: 'absolute', top: 10, right: 10 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ratingText: { fontFamily: fonts.strong, fontSize: 13, color: colors.ink },
  place: { width: 210 },
  wide: { width: '100%' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  name: { flex: 1, fontFamily: fonts.heading, fontSize: 15, color: colors.ink },
  summary: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  person: { width: 290, padding: 16, gap: 14, borderRadius: radius.md, backgroundColor: colors.base, borderWidth: 1, borderColor: colors.line },
  personTop: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  avatar: { borderRadius: radius.pill, backgroundColor: colors.greenSoft, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.heading, color: colors.green },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.greenSoft, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5 },
  tagText: { fontFamily: fonts.medium, fontSize: 12, color: colors.greenDark },
  chip: { height: 44, justifyContent: 'center', paddingHorizontal: 18, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.base },
  chipText: { fontFamily: fonts.medium, fontSize: 14, color: colors.ink },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: gutter, marginBottom: 14 },
  sectionTitle: { flexShrink: 1, fontFamily: fonts.heading, fontSize: 19, color: colors.ink },
  link: { fontFamily: fonts.strong, fontSize: 14, color: colors.green },
  rail: { paddingHorizontal: gutter, gap: 14 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 72, paddingHorizontal: 28 },
});
