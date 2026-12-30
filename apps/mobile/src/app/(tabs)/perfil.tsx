import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { InstallCard } from '@/components/Install';
import type { IconName } from '@/data';
import { colors, fonts, gutter, radius } from '@/theme';

const rows: { icon: IconName; title: string; text: string }[] = [
  { icon: 'translate', title: 'Idioma', text: 'Português, inglês e espanhol' },
  { icon: 'store-plus-outline', title: 'Anuncie seu negócio', text: 'Restaurantes, hotéis, lojas, guias e motoristas' },
  { icon: 'help-circle-outline', title: 'Ajuda', text: 'Fale com o Curte Foz' },
];

export default function Profile() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView contentContainerStyle={{ padding: gutter, paddingTop: insets.top + 16, gap: 12 }}>
      <Text style={styles.title} accessibilityRole="header">Perfil</Text>
      <Text style={styles.text}>Você não precisa de conta para usar o Curte Foz.</Text>
      <InstallCard />
      {rows.map((r) => (
        <View key={r.title} style={styles.row}>
          <MaterialCommunityIcons name={r.icon} size={24} color={colors.green} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{r.title}</Text>
            <Text style={styles.text}>{r.text}</Text>
          </View>
          <Text style={styles.soon}>Em breve</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.title, fontSize: 28, color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: radius.md, backgroundColor: colors.surface },
  name: { fontFamily: fonts.heading, fontSize: 15, color: colors.ink },
  text: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  soon: { fontFamily: fonts.medium, fontSize: 12, color: colors.green },
});
