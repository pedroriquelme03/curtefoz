import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAccount } from '@/account';
import { Empty } from '@/components/ui';
import { SignInButtons } from '@/components/SignIn';
import { colors, fonts, gutter, radius } from '@/theme';

/** Também é a página que o Google Play pede na web: funciona para quem já desinstalou o app. */
export default function DeleteAccount() {
  const { available, status, user, busy, error, remove } = useAccount();
  const [asking, setAsking] = useState(false);
  const [done, setDone] = useState(false);
  const home = () => router.replace('/');

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Stack.Screen options={{ title: 'Excluir conta' }} />
      {done ? (
        <>
          <Text style={styles.title} accessibilityRole="header">Conta excluída</Text>
          <Text style={styles.text} accessibilityLiveRegion="polite">Seus dados e favoritos foram apagados. Você pode continuar usando o Curte Foz sem conta.</Text>
          <Pressable onPress={home} accessibilityRole="button" style={[styles.button, { backgroundColor: colors.green }]}><Text style={styles.buttonText}>Voltar ao início</Text></Pressable>
        </>
      ) : status === 'loading' ? <ActivityIndicator color={colors.green} />
      : !user && !available ? <Empty icon="wifi-off" title="Não foi possível abrir sua conta" text="Confira a internet e tente de novo em alguns minutos." />
      : !user ? (
        <>
          <Text style={styles.title} accessibilityRole="header">Entre para excluir</Text>
          <Text style={styles.text}>Use o mesmo login da sua conta, para termos certeza de que é você. Depois é só confirmar.</Text>
          <SignInButtons back="/conta/excluir" />
        </>
      ) : (
        <>
          <Text style={styles.title} accessibilityRole="header">Excluir sua conta?</Text>
          <Text style={styles.text}>Conta: {user.email}</Text>
          <View style={styles.list}>
            <Text style={styles.text}>• Seu nome, e-mail e favoritos são apagados.</Text>
            <Text style={styles.text}>• Você sai em todos os aparelhos.</Text>
            <Text style={styles.text}>• É na hora e não dá para desfazer.</Text>
          </View>
          {!asking ? (
            <Pressable onPress={() => setAsking(true)} accessibilityRole="button" style={styles.button}><Text style={styles.buttonText}>Excluir minha conta</Text></Pressable>
          ) : (
            <Pressable disabled={busy} onPress={async () => setDone(await remove())} accessibilityRole="button" style={[styles.button, busy && { opacity: 0.6 }]}>
              <Text style={styles.buttonText}>{busy ? 'Excluindo…' : 'Toque de novo para confirmar'}</Text>
            </Pressable>
          )}
          {error && <Text style={[styles.text, { color: colors.danger }]} accessibilityRole="alert">{error}</Text>}
          <Pressable disabled={busy} onPress={() => (router.canGoBack() ? router.back() : home())} accessibilityRole="button" style={styles.cancel}><Text style={styles.cancelText}>Manter minha conta</Text></Pressable>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: gutter, gap: 14 },
  title: { fontFamily: fonts.title, fontSize: 24, color: colors.ink },
  text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.ink },
  list: { padding: 16, gap: 4, borderRadius: radius.md, backgroundColor: colors.surface },
  button: { minHeight: 50, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, borderRadius: radius.pill, backgroundColor: colors.danger },
  buttonText: { fontFamily: fonts.strong, fontSize: 16, color: '#FFF' },
  cancel: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontFamily: fonts.strong, fontSize: 16, color: colors.green },
});
