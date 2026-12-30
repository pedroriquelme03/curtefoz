import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Keyboard, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCatalog } from '@/catalog';
import { Calendar } from '@/components/Calendar';
import { colors, fonts, radius } from '@/theme';
import {
  answer, budgetOptions, choose, dateLimits, fixOptions, formatDate, languageOptions, nextStep, preview, reply, reviewOptions, send, start,
  stayOptions, summary, SURPRISE, todayIso, transportOptions, type Answers, type Chat, type Message, type Option,
} from '@/trip';

// A conversa fica só neste aparelho.
const KEY = 'curtefoz:roteiro:v1';
const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));
const time = (at: number) => new Date(at).toTimeString().slice(0, 5);

function Bubble({ message, children }: { message: Message; children?: ReactNode }) {
  const mine = message.from === 'user';
  return (
    <View style={[styles.bubble, mine ? styles.mine : styles.theirs, !!children && { width: '88%' }]}
      accessibilityLiveRegion={mine ? 'none' : 'polite'}>
      <Text style={styles.text}>{message.text}</Text>
      {children}
      <View style={styles.meta}>
        <Text style={styles.time}>{time(message.at)}</Text>
        {mine && <MaterialCommunityIcons name="check-all" size={15} color={colors.green} />}
      </View>
    </View>
  );
}

function Choices({ options, onPick }: { options: Option[]; onPick: (option: Option) => void }) {
  return (
    <View style={styles.panel}>
      {options.map((o, i) => (
        <Pressable key={o.id} onPress={() => onPick(o)} accessibilityRole="button"
          style={({ pressed }) => [styles.choice, i > 0 && styles.divider, pressed && { backgroundColor: colors.greenSoft }]}>
          <Text style={styles.choiceText}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Checks({ options, onSend }: { options: Option[]; onSend: (picked: Option[]) => void }) {
  const [ids, setIds] = useState<string[]>([]);
  const toggle = (id: string) =>
    setIds((old) => {
      if (old.includes(id)) return old.filter((x) => x !== id);
      // "Quero sugestões" vale sozinha.
      return id === SURPRISE ? [id] : [...old.filter((x) => x !== SURPRISE), id];
    });
  return (
    <View style={styles.panel}>
      {options.map((o, i) => {
        const on = ids.includes(o.id);
        return (
          <Pressable key={o.id} onPress={() => toggle(o.id)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on}
            style={[styles.check, i > 0 && styles.divider]}>
            <MaterialCommunityIcons name={on ? 'checkbox-marked' : 'checkbox-blank-outline'} size={24} color={on ? colors.green : colors.muted} />
            <Text style={[styles.text, { flex: 1 }]}>{o.label}</Text>
          </Pressable>
        );
      })}
      <Pressable onPress={() => onSend(options.filter((o) => ids.includes(o.id)))} disabled={!ids.length} accessibilityRole="button"
        accessibilityState={{ disabled: !ids.length }} style={[styles.confirm, !ids.length && { opacity: 0.45 }]}>
        <Text style={styles.confirmText}>Enviar</Text>
      </Pressable>
    </View>
  );
}

export default function TripChat() {
  const insets = useSafeAreaInsets();
  const { byCategory } = useCatalog();
  const [chat, setChat] = useState<Chat>();
  const [draft, setDraft] = useState('');
  const [keyboard, setKeyboard] = useState(false);
  const [asking, setAsking] = useState(false);
  const list = useRef<ScrollViewInstance>(null);

  const attractions = useMemo<Option[]>(
    () => [...byCategory('atrativos'), ...byCategory('cachoeiras')].map((i) => ({ id: i.id, label: i.name })), [byCategory]);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        const saved: Chat | null = raw ? JSON.parse(raw) : null;
        // Uma viagem que já começou não serve mais de rascunho.
        const old = saved?.answers.arrival && saved.answers.arrival < todayIso();
        if (active) setChat(saved && !old ? saved : start());
      })
      .catch(() => { if (active) setChat(start()); });
    return () => { active = false; };
  }, []);

  useEffect(() => { if (chat) AsyncStorage.setItem(KEY, JSON.stringify(chat)).catch(() => {}); }, [chat]);

  // Quem falou por último foi a pessoa: o assistente "digita" e responde. Vale também ao reabrir a tela.
  const typing = chat?.messages.at(-1)?.from === 'user';
  useEffect(() => {
    if (!typing) return;
    const timer = setTimeout(() => setChat((c) => c && reply(c)), 800);
    return () => clearTimeout(timer);
  }, [typing]);

  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => { setKeyboard(true); list.current?.scrollToEnd({ animated: true }); });
    const hidden = Keyboard.addListener('keyboardDidHide', () => setKeyboard(false));
    return () => { shown.remove(); hidden.remove(); };
  }, []);

  const submit = () => {
    if (!chat || typing || !draft.trim()) return;
    setChat(send(chat, draft, attractions));
    setDraft('');
  };
  const restart = () => { setAsking(false); setDraft(''); setChat(start()); };

  const step = chat?.stage === 'asking' ? nextStep(chat.answers) : undefined;

  const controls = () => {
    if (!chat || typing) return null;
    const act = (patch: Answers, text: string) => { Keyboard.dismiss(); setChat(answer(chat, patch, text)); };
    const pick = (option: Option) => setChat(choose(chat, option));
    if (chat.stage === 'review') return <Choices options={reviewOptions} onPick={pick} />;
    if (chat.stage === 'fixing') return <Choices options={fixOptions} onPick={pick} />;
    if (chat.stage === 'ready') {
      return <Choices options={[{ id: 'corrigir', label: 'Corrigir algo' }, { id: 'novo', label: 'Começar de novo' }]}
        onPick={(o) => (o.id === 'novo' ? setAsking(true) : pick(o))} />;
    }
    const many = (key: 'transport' | 'attractions' | 'languages', options: Option[]) =>
      <Checks key={key} options={options} onSend={(picked) => act({ [key]: picked.map((o) => o.id) }, picked.map((o) => o.label).join(', '))} />;
    switch (step) {
      case 'people':
        return (
          <View style={styles.numbers}>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <Pressable key={n} onPress={() => act({ people: n }, String(n))} accessibilityRole="button" accessibilityLabel={n === 1 ? '1 pessoa' : `${n} pessoas`}
                style={({ pressed }) => [styles.number, pressed && { backgroundColor: colors.greenSoft }]}>
                <Text style={styles.choiceText}>{n}</Text>
              </Pressable>
            ))}
          </View>
        );
      case 'arrival':
      case 'departure': {
        const limits = dateLimits(step, chat.answers);
        return <View style={styles.panel}><Calendar key={step + limits.min} {...limits} onPick={(date) => act({ [step]: date }, formatDate(date))} /></View>;
      }
      case 'stay': return <Choices options={stayOptions} onPick={(o) => act({ stay: o.id as Answers['stay'] }, o.label)} />;
      case 'transport': return many('transport', transportOptions);
      case 'attractions': return many('attractions', [...attractions, { id: SURPRISE, label: 'Quero sugestões' }]);
      case 'budget': return <Choices options={budgetOptions} onPick={(o) => act({ budget: o.id as Answers['budget'] }, o.label)} />;
      case 'languages': return many('languages', languageOptions);
      default: return null;
    }
  };

  const last = chat?.messages.at(-1);

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel="Voltar" style={styles.headerButton}>
          <MaterialCommunityIcons name="arrow-left" size={25} color="#FFF" />
        </Pressable>
        <View style={styles.avatar}><MaterialCommunityIcons name="creation" size={22} color={colors.green} /></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name} accessibilityRole="header">Roteiro Curte Foz</Text>
          <Text style={styles.status}>{typing ? 'digitando…' : 'assistente virtual'}</Text>
        </View>
        <Pressable onPress={() => setAsking(true)} accessibilityRole="button" accessibilityLabel="Começar de novo" style={styles.headerButton}>
          <MaterialCommunityIcons name="restart" size={25} color="#FFF" />
        </Pressable>
      </View>

      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView ref={list} style={{ flex: 1 }} contentContainerStyle={styles.thread} keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}>
          {chat?.messages.map((m) => (
            <Bubble key={m.id} message={m}>
              {/* Cartões antigos somem da conversa quando a resposta muda, para não mostrar dado velho. */}
              {m.card && m.id === chat.messages.findLast((x) => x.card)?.id && !nextStep(chat.answers) ? (
                m.card === 'summary' ? (
                  <View style={styles.card}>
                    {summary(chat.answers, attractions).map((r) => (
                      <View key={r.label}>
                        <Text style={styles.label}>{r.label}</Text>
                        <Text style={styles.value}>{r.value}</Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <View style={styles.card}>
                    {preview(chat.answers, attractions).map((d) => (
                      <View key={d.title}>
                        <Text style={styles.day}>{d.title}</Text>
                        <Text style={styles.text}>{d.items.join(' → ')}</Text>
                      </View>
                    ))}
                    <Text style={styles.warning}>Exemplo automático. A inteligência artificial ainda não está ligada, então horários, distâncias e preços não foram considerados.</Text>
                  </View>
                )
              ) : null}
            </Bubble>
          ))}
          {typing && (
            <View style={[styles.bubble, styles.theirs, styles.typing]} accessibilityLabel="Digitando">
              {[0.35, 0.6, 0.9].map((opacity) => <View key={opacity} style={[styles.dot, { opacity }]} />)}
            </View>
          )}
          {/* A chave recria as opções a cada pergunta, sem levar marcações de uma para outra. */}
          <View key={last?.id} style={styles.controls}>{controls()}</View>
        </ScrollView>

        <View style={[styles.composer, { paddingBottom: 8 + (keyboard ? 0 : insets.bottom) }]}>
          <TextInput value={draft} onChangeText={setDraft} onSubmitEditing={submit} submitBehavior="submit" returnKeyType="send" maxLength={300}
            placeholder={step === 'ages' ? 'Ex.: 34, 32, 5' : step === 'arrival' || step === 'departure' ? 'Ex.: 15/03' : 'Mensagem'}
            placeholderTextColor={colors.muted} accessibilityLabel="Mensagem" style={styles.input} />
          <Pressable onPress={submit} disabled={typing || !draft.trim()} accessibilityRole="button" accessibilityLabel="Enviar mensagem"
            style={[styles.send, (typing || !draft.trim()) && { opacity: 0.5 }]}>
            <MaterialCommunityIcons name="send" size={22} color="#FFF" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <Modal visible={asking} transparent animationType="fade" onRequestClose={() => setAsking(false)}>
        <View style={styles.backdrop}>
          <View style={styles.dialog}>
            <Text style={styles.value}>Começar de novo? As respostas desta conversa serão apagadas.</Text>
            <View style={styles.dialogActions}>
              <Pressable onPress={() => setAsking(false)} accessibilityRole="button" style={styles.dialogButton}><Text style={styles.choiceText}>Cancelar</Text></Pressable>
              <Pressable onPress={restart} accessibilityRole="button" style={[styles.dialogButton, { backgroundColor: colors.green }]}><Text style={styles.confirmText}>Começar de novo</Text></Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#E6EFEA' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 6, paddingBottom: 8, backgroundColor: colors.greenDark },
  headerButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF' },
  name: { fontFamily: fonts.strong, fontSize: 16, color: '#FFF' },
  status: { fontFamily: fonts.body, fontSize: 13, color: '#D5E8DD' },

  thread: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: 12, paddingBottom: 16, gap: 6 },
  bubble: { maxWidth: '88%', paddingHorizontal: 12, paddingTop: 8, paddingBottom: 5, borderRadius: 14 },
  theirs: { alignSelf: 'flex-start', borderTopLeftRadius: 3, backgroundColor: colors.base },
  mine: { alignSelf: 'flex-end', borderTopRightRadius: 3, backgroundColor: '#C9EBD8' },
  text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: colors.ink },
  meta: { flexDirection: 'row', alignSelf: 'flex-end', alignItems: 'center', gap: 3 },
  time: { fontFamily: fonts.body, fontSize: 11.5, color: colors.muted },
  typing: { flexDirection: 'row', gap: 5, paddingVertical: 14 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.muted },

  controls: { width: '88%' },
  panel: { borderRadius: 14, overflow: 'hidden', backgroundColor: colors.base },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  choice: { minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  choiceText: { fontFamily: fonts.strong, fontSize: 16, color: colors.green },
  check: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 8 },
  confirm: { minHeight: 46, margin: 10, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, backgroundColor: colors.green },
  confirmText: { fontFamily: fonts.strong, fontSize: 16, color: '#FFF' },
  numbers: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  number: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.base },

  card: { marginTop: 10, paddingTop: 10, gap: 10, borderTopWidth: 1, borderTopColor: colors.line },
  label: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  value: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22, color: colors.ink },
  day: { fontFamily: fonts.strong, fontSize: 14, color: colors.green },
  warning: { padding: 10, borderRadius: radius.sm, fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.ink, backgroundColor: '#FFF3CD' },

  composer: { width: '100%', maxWidth: 640, alignSelf: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 10, paddingTop: 8 },
  input: { flex: 1, minWidth: 0, height: 48, paddingHorizontal: 18, borderRadius: radius.pill, backgroundColor: colors.base, fontFamily: fonts.body, fontSize: 16, color: colors.ink },
  send: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.green },

  backdrop: { flex: 1, justifyContent: 'center', padding: 28, backgroundColor: 'rgba(7,35,23,0.6)' },
  dialog: { maxWidth: 420, width: '100%', alignSelf: 'center', gap: 18, padding: 22, borderRadius: radius.lg, backgroundColor: colors.base },
  dialogActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 },
  dialogButton: { minHeight: 46, justifyContent: 'center', paddingHorizontal: 18, borderRadius: radius.pill },
});
