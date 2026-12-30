import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IconName } from '@/data';
import { colors, fonts } from '@/theme';

const tab = (title: string, on: IconName, off: IconName) => ({
  title,
  tabBarIcon: ({ color, focused }: { color: any; focused: boolean }) => (
    <MaterialCommunityIcons name={focused ? on : off} size={25} color={color} />
  ),
});

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.base },
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 16 },
        tabBarStyle: { height: 62 + bottom, paddingTop: 5, paddingBottom: bottom + 4, backgroundColor: colors.base, borderTopColor: colors.line },
      }}>
      <Tabs.Screen name="index" options={tab('Início', 'home', 'home-outline')} />
      <Tabs.Screen name="explorar" options={tab('Explorar', 'compass', 'compass-outline')} />
      {/* A conversa abre em tela cheia, sem a barra de abas, para sobrar espaço com o teclado aberto. */}
      <Tabs.Screen name="montar" options={tab('Roteiro', 'creation', 'creation-outline')}
        listeners={{ tabPress: (event) => { event.preventDefault(); router.push('/roteiro'); } }} />
      <Tabs.Screen name="favoritos" options={tab('Favoritos', 'heart', 'heart-outline')} />
      <Tabs.Screen name="perfil" options={tab('Perfil', 'account', 'account-outline')} />
    </Tabs>
  );
}
