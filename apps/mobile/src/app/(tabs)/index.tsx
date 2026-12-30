import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { InstallCard } from '@/components/Install';
import { Promo } from '@/components/Promo';
import { useCatalog } from '@/catalog';
import { CatalogStatus, openCategory, Section } from '@/components/ui';
import { colors, fonts, gutter, radius } from '@/theme';

export default function Home() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { categories, status } = useCatalog();
  const [query, setQuery] = useState('');
  const submit = () => router.navigate({ pathname: '/explorar', params: { q: query.trim(), t: String(Date.now()) } });

  return (
    <ScrollView style={{ backgroundColor: colors.base }} contentContainerStyle={{ paddingBottom: 32 }}
      showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      {focused && <StatusBar style="light" />}
      <View style={[styles.hero, { height: 360 + insets.top }]}>
        <Image source={require('../../../assets/hero-cataratas.jpg')} style={styles.photo} contentFit="cover"
          accessibilityLabel="Cataratas do Iguaçu" />
        <LinearGradient colors={['rgba(8,56,104,0.75)', 'rgba(8,56,104,0.45)', 'rgba(8,56,104,0)']} locations={[0, 0.6, 1]}
          style={[styles.sky, { height: 170 + insets.top }]} />
        <View style={[styles.heroText, { paddingTop: insets.top + 28 }]}>
          <Text style={styles.welcome}>Bem-vindo a</Text>
          <Text style={styles.city} accessibilityRole="header">Foz do Iguaçu</Text>
        </View>
        <View style={styles.search}>
          <TextInput value={query} onChangeText={setQuery} onSubmitEditing={submit} returnKeyType="search"
            placeholder="O que você quer fazer hoje?" placeholderTextColor={colors.muted}
            accessibilityLabel="Buscar no Curte Foz" style={styles.input} />
          <Pressable onPress={submit} accessibilityRole="button" accessibilityLabel="Buscar" style={styles.searchButton}>
            <MaterialCommunityIcons name="magnify" size={25} color={colors.ink} />
          </Pressable>
        </View>
      </View>

      <View style={styles.sheet}>
        {status !== 'ready' ? <CatalogStatus /> : (<>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
          {categories.map((c) => (
            <Pressable key={c.id} onPress={() => openCategory(c.id)} accessibilityRole="button" accessibilityLabel={c.title}
              style={({ pressed }) => [styles.category, pressed && { opacity: 0.7 }]}>
              <View style={styles.tile}><MaterialCommunityIcons name={c.icon} size={28} color="#FFF" /></View>
              <Text style={styles.categoryText} numberOfLines={1}>{c.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <Promo />
        <InstallCard dismissible />
        <Section title="Mais procurados" category="atrativos" />
        <Section title="Cachoeiras" category="cachoeiras" />
        <Section title="Motoristas privados" category="motoristas" />
        <Section title="Onde comer" category="restaurantes" />
        <Section title="Guias de turismo" category="guias" />
        <Section title="Onde ficar" category="hoteis" />
        <Section title="Casas para alugar" category="casas" />
        <Section title="Mochileiros e motorhome" category="mochileiros" />
        </>)}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: '#0B5E9F' },
  photo: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  sky: { position: 'absolute', left: 0, right: 0, top: 0 },
  heroText: { paddingHorizontal: gutter },
  welcome: { fontFamily: fonts.medium, fontSize: 19, color: '#FFF' },
  city: { fontFamily: fonts.title, fontSize: 34, lineHeight: 44, color: '#FFF' },
  search: { position: 'absolute', left: gutter, right: gutter, bottom: 52, height: 54, flexDirection: 'row', borderRadius: radius.pill, backgroundColor: '#FFF', overflow: 'hidden' },
  input: { flex: 1, minWidth: 0, paddingHorizontal: 20, fontFamily: fonts.body, fontSize: 16, color: colors.ink },
  searchButton: { width: 60, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  sheet: { marginTop: -28, paddingTop: 28, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, backgroundColor: colors.base },
  categories: { paddingHorizontal: gutter - 8, gap: 2 },
  category: { width: 88, alignItems: 'center', gap: 8 },
  tile: { width: 60, height: 60, borderRadius: radius.md, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' },
  categoryText: { fontFamily: fonts.medium, fontSize: 12.5, color: colors.ink },
});
