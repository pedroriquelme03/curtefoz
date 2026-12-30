import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, gutter, radius } from '@/theme';

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
type Mode = 'button' | 'ios';
const KEY = 'curtefoz:instalar:dispensado';

/** O aviso do Chrome pode chegar antes do app abrir; o app.html guarda em window.installEvent. */
const saved = () => (window as unknown as { installEvent?: InstallEvent }).installEvent;

/** Convite para instalar o PWA. Não aparece nos apps das lojas nem quando já está instalado. */
export function InstallCard({ dismissible }: { dismissible?: boolean }) {
  const [mode, setMode] = useState<Mode>();
  const [dismissed, setDismissed] = useState(!!dismissible);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    if (dismissible) AsyncStorage.getItem(KEY).then((v) => setDismissed(!!v)).catch(() => setDismissed(false));
    const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone;
    if (standalone) return;
    // O iPad se apresenta como Mac, mas tem tela de toque.
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    if (ios) setMode('ios');
    else if (saved()) setMode('button');
    const ready = () => setMode('button');
    const done = () => setMode(undefined);
    window.addEventListener('installready', ready);
    window.addEventListener('appinstalled', done);
    return () => { window.removeEventListener('installready', ready); window.removeEventListener('appinstalled', done); };
  }, [dismissible]);

  if (!mode || dismissed) return null;

  const install = async () => {
    const event = saved();
    if (!event) return;
    await event.prompt();
    // O navegador só deixa usar o convite uma vez.
    (window as unknown as { installEvent?: InstallEvent }).installEvent = undefined;
    setMode(undefined);
  };
  const dismiss = () => { setDismissed(true); AsyncStorage.setItem(KEY, '1').catch(() => {}); };

  return (
    <View style={[styles.card, dismissible && { marginHorizontal: gutter, marginTop: 22 }]}>
      <MaterialCommunityIcons name="cellphone-arrow-down" size={26} color={colors.green} />
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>Instale o Curte Foz</Text>
        <Text style={styles.text}>
          {mode === 'ios' ? 'No Safari, toque em Compartilhar e em “Adicionar à Tela de Início”.' : 'Fica na tela inicial e abre mesmo sem internet.'}
        </Text>
      </View>
      {mode === 'button' && (
        <Pressable onPress={install} accessibilityRole="button" accessibilityLabel="Instalar o Curte Foz" style={styles.button}><Text style={styles.buttonText}>Instalar</Text></Pressable>
      )}
      {dismissible && (
        <Pressable onPress={dismiss} accessibilityRole="button" accessibilityLabel="Dispensar" style={styles.close}>
          <MaterialCommunityIcons name="close" size={20} color={colors.muted} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.md, backgroundColor: colors.greenSoft },
  title: { fontFamily: fonts.heading, fontSize: 15, color: colors.ink },
  text: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  button: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: colors.green },
  buttonText: { fontFamily: fonts.strong, fontSize: 14, color: '#FFF' },
  close: { width: 36, height: 44, marginRight: -8, alignItems: 'center', justifyContent: 'center' },
});
