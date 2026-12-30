import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { openPage, useAccount } from '@/account';
import { colors, fonts, radius } from '@/theme';

/** Botões de login. O G colorido e o botão preto seguem as regras de marca do Google e da Apple. */
export function SignInButtons({ back }: { back?: '/perfil' | '/conta/excluir' }) {
  const { providers, busy, error, signIn } = useAccount();
  // No iPhone, a Apple pede que o botão dela venha com o mesmo destaque; aqui vem primeiro.
  const order = Platform.OS === 'ios' ? [...providers].reverse() : providers;
  return (
    <View style={{ gap: 10 }}>
      {order.map((p) => (
        <Pressable key={p} disabled={busy} onPress={() => signIn(p, back)} accessibilityRole="button"
          style={({ pressed }) => [styles.button, p === 'apple' && styles.apple, (pressed || busy) && { opacity: 0.7 }]}>
          {p === 'apple' ? <MaterialCommunityIcons name="apple" size={22} color="#FFF" />
            : <Image source={require('../../assets/google-g.png')} style={{ width: 20, height: 20 }} />}
          <Text style={[styles.label, p === 'apple' && { color: '#FFF' }]}>{p === 'apple' ? 'Continuar com a Apple' : 'Continuar com o Google'}</Text>
        </Pressable>
      ))}
      {busy && <ActivityIndicator color={colors.green} />}
      {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
      <Text style={styles.legal}>
        Ao continuar, você aceita os <Text style={styles.link} accessibilityRole="link" onPress={() => openPage('/termos')}>Termos de uso</Text> e a{' '}
        <Text style={styles.link} accessibilityRole="link" onPress={() => openPage('/privacidade')}>Política de Privacidade</Text>.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 16,
    borderRadius: radius.pill, borderWidth: 1, borderColor: '#747775', backgroundColor: '#FFF',
  },
  apple: { backgroundColor: '#000', borderColor: '#000' },
  label: { fontFamily: fonts.medium, fontSize: 16, color: '#1F1F1F' },
  error: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.danger },
  legal: { fontFamily: fonts.body, fontSize: 13, lineHeight: 20, color: colors.muted },
  link: { fontFamily: fonts.strong, color: colors.green, textDecorationLine: 'underline' },
});
