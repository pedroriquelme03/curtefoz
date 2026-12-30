import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Linking from 'expo-linking';
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { mapUrl, outboundUrl, useCatalog } from '@/catalog';
import { Avatar, CatalogStatus, Cover, Empty, FavoriteButton, Rating, Tag } from '@/components/ui';
import { colors, fonts, gutter, radius } from '@/theme';

const buttons = {
  site: { icon: 'open-in-new', label: 'Ir para o site oficial', opens: 'o site do parceiro' },
  airbnb: { icon: 'open-in-new', label: 'Ver no Airbnb', opens: 'o anúncio no Airbnb' },
  whatsapp: { icon: 'whatsapp', label: 'Chamar no WhatsApp', opens: 'o WhatsApp do parceiro' },
} as const;

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function ItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const [notice, setNotice] = useState<string>();
  const { getItem, getCategory, status } = useCatalog();
  const item = getItem(id);

  if (status !== 'ready') return <View style={{ flex: 1, paddingTop: insets.top }}><CatalogStatus /></View>;
  if (!item) {
    return (
      <View style={{ flex: 1, paddingTop: insets.top }}>
        <Empty icon="magnify" title="Página não encontrada" text="Este cadastro não existe mais." />
        <Pressable onPress={goBack} accessibilityRole="button" style={[styles.cta, { marginHorizontal: gutter }]}>
          <Text style={styles.ctaText}>Voltar</Text>
        </Pressable>
      </View>
    );
  }

  const category = getCategory(item.category);
  const url = outboundUrl(item);
  const button = buttons[item.contact ?? (item.category === 'casas' ? 'airbnb' : 'whatsapp')];

  const map = mapUrl(item);
  // Lugar público (cachoeira, mirante) só tem o mapa; aí ele vira o botão principal.
  const contactless = !item.contact && !!map;

  const act = async (url: string | undefined) => {
    if (!url) {
      setNotice(
        item.sample
          ? `${item.name} é um cadastro de exemplo. No app final, este botão abre ${button.opens} e conta o clique.`
          : `${item.name} ainda não tem um contato cadastrado.`,
      );
      return;
    }
    try {
      // Na web, outra aba: na mesma, a pessoa sairia do app.
      if (Platform.OS === 'web') window.open(url, '_blank', 'noopener');
      else await Linking.openURL(url);
    } catch {
      setNotice('Não foi possível abrir o link. Confira sua conexão e tente de novo.');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.base }}>
      {focused && <StatusBar style="light" />}
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <Cover item={item} style={{ height: (category?.person ? 200 : 300) + insets.top }} iconSize={category?.person ? 0 : 88} />
        <LinearGradient colors={['rgba(7,71,45,0.6)', 'rgba(7,71,45,0)']} style={[styles.shade, { height: insets.top + 80 }]} />
        <View style={styles.sheet}>
          {category?.person && <View style={styles.avatar}><Avatar name={item.name} size={88} /></View>}
          <Text style={styles.category}>{category?.title}</Text>
          <View style={styles.titleRow}>
            <Text style={styles.title} accessibilityRole="header">{item.name}</Text>
            <Rating value={item.rating} />
          </View>
          <View style={styles.tags}>
            {item.tags.map((t) => <Tag key={t} label={t} />)}
          </View>
          <Text style={styles.about}>{item.about}</Text>
          <View style={styles.facts}>
            {item.location && (
              <View style={styles.fact}>
                <MaterialCommunityIcons name="map-marker-outline" size={22} color={colors.green} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.factLabel}>Localização</Text>
                  <Text style={styles.factValue}>{item.location}</Text>
                </View>
              </View>
            )}
            {item.facts.map((f) => (
              <View key={f.label} style={styles.fact}>
                <MaterialCommunityIcons name={f.icon} size={22} color={colors.green} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.factLabel}>{f.label}</Text>
                  <Text style={styles.factValue}>{f.value}</Text>
                </View>
              </View>
            ))}
          </View>
          {item.sample && <Text style={styles.sample}>Cadastro de exemplo, criado para o protótipo.</Text>}
        </View>
      </ScrollView>

      <View style={[styles.top, { top: insets.top + 8 }]}>
        <Pressable onPress={goBack} hitSlop={6} accessibilityRole="button" accessibilityLabel="Voltar" style={styles.back}>
          <MaterialCommunityIcons name="chevron-left" size={28} color="#FFF" />
        </Pressable>
        <FavoriteButton id={item.id} name={item.name} />
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Pressable onPress={() => act(contactless ? map : url)} accessibilityRole="button" style={({ pressed }) => [styles.cta, { flex: 1 }, pressed && { opacity: 0.85 }]}>
          <MaterialCommunityIcons name={contactless ? 'directions' : button.icon} size={21} color="#FFF" />
          <Text style={styles.ctaText}>{contactless ? 'Como chegar' : button.label}</Text>
        </Pressable>
        {map && !contactless && (
          <Pressable onPress={() => act(map)} accessibilityRole="button" accessibilityLabel="Como chegar" style={({ pressed }) => [styles.route, pressed && { opacity: 0.7 }]}>
            <MaterialCommunityIcons name="directions" size={26} color={colors.green} />
          </Pressable>
        )}
      </View>

      <Modal visible={!!notice} transparent animationType="fade" onRequestClose={() => setNotice(undefined)}>
        <View style={styles.backdrop}>
          <View style={styles.dialog}>
            <Text style={styles.about}>{notice}</Text>
            <Pressable onPress={() => setNotice(undefined)} accessibilityRole="button" style={styles.cta}>
              <Text style={styles.ctaText}>Entendi</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  shade: { position: 'absolute', top: 0, left: 0, right: 0 },
  top: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(7,71,45,0.72)', alignItems: 'center', justifyContent: 'center' },
  sheet: { marginTop: -28, padding: gutter, paddingTop: 26, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, backgroundColor: colors.base },
  avatar: { alignSelf: 'flex-start', marginTop: -74, marginBottom: 12, borderRadius: radius.pill, borderWidth: 4, borderColor: colors.base },
  category: { fontFamily: fonts.medium, fontSize: 14, color: colors.green },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1, fontFamily: fonts.title, fontSize: 26, lineHeight: 34, color: colors.ink },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  about: { marginVertical: 18, fontFamily: fonts.body, fontSize: 16, lineHeight: 25, color: colors.ink },
  facts: { borderRadius: radius.md, backgroundColor: colors.surface, padding: 16, gap: 16 },
  fact: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  factLabel: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  factValue: { fontFamily: fonts.strong, fontSize: 15, color: colors.ink },
  sample: { marginTop: 16, fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  route: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.greenSoft },
  footer: { flexDirection: 'row', gap: 10, paddingHorizontal: gutter, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.base },
  cta: { height: 54, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, backgroundColor: colors.green },
  ctaText: { fontFamily: fonts.strong, fontSize: 16, color: '#FFF' },
  backdrop: { flex: 1, justifyContent: 'center', padding: 28, backgroundColor: 'rgba(7,35,23,0.6)' },
  dialog: { maxWidth: 420, width: '100%', alignSelf: 'center', borderRadius: radius.lg, backgroundColor: colors.base, padding: 22 },
});
