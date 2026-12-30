import { Redirect } from 'expo-router';

/** Só existe para a aba aparecer; o toque abre /roteiro (veja _layout.tsx). */
export default function BuildTab() {
  return <Redirect href="/roteiro" />;
}
