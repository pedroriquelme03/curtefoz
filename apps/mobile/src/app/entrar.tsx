import { Redirect } from 'expo-router';

/** No Android, a volta do login também chega como link do app. Quem termina o login é o AccountProvider. */
export default function BackFromLogin() {
  return <Redirect href="/perfil" />;
}
