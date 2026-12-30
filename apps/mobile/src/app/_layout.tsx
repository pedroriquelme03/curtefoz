import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold';
import { Poppins_700Bold } from '@expo-google-fonts/poppins/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { Platform, View } from 'react-native';

import { AccountProvider } from '@/account';
import { CatalogProvider } from '@/catalog';
import { FavoritesProvider } from '@/favorites';
import { colors, fonts } from '@/theme';

export default function RootLayout() {
  const [loaded, error] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Poppins_600SemiBold, Poppins_700Bold });
  if (!loaded && !error) return null;
  return (
    <CatalogProvider>
    <AccountProvider>
    <FavoritesProvider>
      {/* No computador, o PWA fica em uma coluna do tamanho de um celular grande. */}
      <View style={Platform.OS === 'web' ? { flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center' } : { flex: 1 }}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.base },
          headerTintColor: colors.green,
          headerTitleStyle: { fontFamily: fonts.heading, color: colors.ink },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Início' }} />
        <Stack.Screen name="roteiro" options={{ headerShown: false }} />
        <Stack.Screen name="item/[id]" options={{ headerShown: false }} />
      </Stack>
      </View>
    </FavoritesProvider>
    </AccountProvider>
    </CatalogProvider>
  );
}
