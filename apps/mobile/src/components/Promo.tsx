import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import type { CategoryId, IconName } from '@/data';
import { colors, fonts, gutter, radius } from '@/theme';
import { openCategory } from './ui';

const MAX_WIDTH = 600;

const promos: { kicker: string; title: string; cta: string; icon: IconName; category?: CategoryId }[] = [
  { kicker: 'Não sabe por onde começar?', title: 'Monte seu roteiro conversando', cta: 'Montar roteiro', icon: 'creation' },
  { kicker: 'Grupo, bagagem ou fronteira?', title: 'Motorista privado para o seu roteiro', cta: 'Ver motoristas', icon: 'van-passenger', category: 'motoristas' },
  { kicker: 'Bateu a fome?', title: 'Do churrasco à cozinha árabe', cta: 'Ver restaurantes', icon: 'silverware-fork-knife', category: 'restaurantes' },
  { kicker: 'Conheça com quem é daqui', title: 'Guias que falam a sua língua', cta: 'Ver guias', icon: 'map-marker-account', category: 'guias' },
];

export function Promo() {
  const screen = useWindowDimensions().width;
  const [width, setWidth] = useState(Math.min(screen, MAX_WIDTH));
  const [page, setPage] = useState(0);
  return (
    <View style={{ marginTop: 26 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={32}
        onScroll={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}>
        {promos.map((p) => (
          <View key={p.title} style={{ width, paddingHorizontal: gutter }}>
            <LinearGradient colors={[colors.greenDark, colors.green]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
              <View style={styles.circle}><MaterialCommunityIcons name={p.icon} size={62} color="#FFF" /></View>
              <View style={styles.text}>
                <Text style={styles.kicker}>{p.kicker}</Text>
                <Text style={styles.title}>{p.title}</Text>
                <Pressable onPress={() => (p.category ? openCategory(p.category) : router.push('/roteiro'))} accessibilityRole="button"
                  style={({ pressed }) => [styles.cta, pressed && { opacity: 0.8 }]}>
                  <Text style={styles.ctaText}>{p.cta}</Text>
                </Pressable>
              </View>
            </LinearGradient>
          </View>
        ))}
      </ScrollView>
      <View style={styles.dots}>
        {promos.map((p, i) => <View key={p.title} style={[styles.dot, i === page && styles.dotOn]} />)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: 176, borderRadius: radius.md, overflow: 'hidden', justifyContent: 'center' },
  circle: { position: 'absolute', right: -34, top: -12, bottom: -12, width: 170, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center', paddingRight: 24 },
  text: { width: '66%', padding: 18, gap: 6 },
  kicker: { fontFamily: fonts.medium, fontSize: 13, color: '#FFF' },
  title: { fontFamily: fonts.title, fontSize: 19, lineHeight: 25, color: '#FFF' },
  cta: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', marginTop: 6, paddingHorizontal: 18, borderRadius: radius.pill, backgroundColor: colors.accent },
  ctaText: { fontFamily: fonts.strong, fontSize: 14, color: colors.ink },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 12 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.line },
  dotOn: { width: 20, backgroundColor: colors.green },
});
