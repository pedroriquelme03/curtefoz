import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { openPage, useAccount } from '@/account';
import { LIVE } from '@/catalog';
import { InstallCard } from '@/components/Install';
import { SignInButtons } from '@/components/SignIn';
import type { IconName } from '@/data';
import { colors, fonts, gutter, radius } from '@/theme';

function Row({ icon, title, danger, onPress }: { icon: IconName; title: string; danger?: boolean; onPress: () => void }) {
  const color = danger ? colors.danger : colors.green;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <MaterialCommunityIcons name={icon} size={24} color={color} />
      <Text style={[styles.name, { flex: 1 }, danger && { color }]}>{title}</Text>
      <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
    </Pressable>
  );
}

export default function Profile() {
  const insets = useSafeAreaInsets();
  const { available, user, busy, error, signOut } = useAccount();
  return (
    <ScrollView contentContainerStyle={{ padding: gutter, paddingTop: insets.top + 16, gap: 12 }}>
      <Text style={styles.title} accessibilityRole="header">Perfil</Text>
      {user ? (
        <View style={styles.card}>
          <Text style={styles.name}>{user.name || 'Sua conta'}</Text>
          <Text style={styles.text}>{user.email}</Text>
          <Text style={styles.text}>Seus favoritos ficam salvos na sua conta.</Text>
          <Pressable disabled={busy} onPress={signOut} accessibilityRole="button" style={styles.out}><Text style={styles.outText}>Sair</Text></Pressable>
          {error && <Text style={[styles.text, { color: colors.danger }]} accessibilityRole="alert">{error}</Text>}
        </View>
      ) : available ? (
        <View style={styles.card}>
          <Text style={styles.name}>Guarde seus favoritos</Text>
          <Text style={[styles.text, { marginBottom: 10 }]}>Entre para ver a mesma lista em outro aparelho. O app funciona todo sem conta.</Text>
          <SignInButtons />
        </View>
      ) : (
        <Text style={styles.text}>Você não precisa de conta para usar o Curte Foz.</Text>
      )}
      <InstallCard />
      {LIVE && (
        <>
          <Row icon="help-circle-outline" title="Ajuda e contato" onPress={() => openPage('/ajuda')} />
          <Row icon="shield-lock-outline" title="Política de Privacidade" onPress={() => openPage('/privacidade')} />
          <Row icon="file-document-outline" title="Termos de uso" onPress={() => openPage('/termos')} />
        </>
      )}
      {user && <Row icon="account-remove-outline" title="Excluir minha conta" danger onPress={() => router.push('/conta/excluir')} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.title, fontSize: 28, color: colors.ink },
  card: { padding: 16, borderRadius: radius.md, backgroundColor: colors.greenSoft, gap: 4 },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14, borderRadius: radius.md, backgroundColor: colors.surface },
  name: { fontFamily: fonts.heading, fontSize: 15, color: colors.ink },
  text: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  out: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', marginTop: 8, paddingHorizontal: 20, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.green },
  outText: { fontFamily: fonts.strong, fontSize: 14, color: colors.green },
});
