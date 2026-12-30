import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import { useAccount } from '@/account';

const KEY = 'curtefoz:favoritos';
const PENDING = 'curtefoz:favoritos:pendentes';
type Value = { ids: string[]; toggle: (id: string) => void };
const Context = createContext<Value>({ ids: [], toggle: () => {} });

/** Mudanças ainda não enviadas à conta: true = salvou, false = tirou. */
type Pending = Record<string, boolean>;
const apply = (ids: string[], pending: Pending) =>
  [...ids.filter((id) => pending[id] !== false), ...Object.keys(pending).filter((id) => pending[id] && !ids.includes(id))];

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user, left, call } = useAccount();
  const [ids, setIds] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const current = useRef<string[]>([]);
  // null: nunca sincronizou com uma conta, então tudo o que está no aparelho é novidade para ela.
  const pending = useRef<Pending | null>(null);
  const syncing = useRef(false);

  const save = useCallback((next: string[]) => {
    current.current = next;
    setIds(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  }, []);
  const savePending = useCallback((next: Pending | null) => {
    pending.current = next;
    (next ? AsyncStorage.setItem(PENDING, JSON.stringify(next)) : AsyncStorage.removeItem(PENDING)).catch(() => {});
  }, []);

  useEffect(() => {
    Promise.all([AsyncStorage.getItem(KEY), AsyncStorage.getItem(PENDING)])
      .then(([raw, waiting]) => {
        const stored: string[] = raw ? JSON.parse(raw) : [];
        // Um toque dado antes da leitura terminar continua valendo.
        const early = current.current;
        current.current = [...stored, ...early.filter((id) => !stored.includes(id))];
        setIds(current.current);
        if (waiting) pending.current = JSON.parse(waiting);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const signedIn = !!user;
  const sync = useCallback(async () => {
    if (syncing.current) return;
    syncing.current = true;
    try {
      for (;;) {
        const sent: Pending = pending.current ?? Object.fromEntries(current.current.map((id) => [id, true]));
        pending.current = sent;
        const response = await call('/api/conta/favoritos', 'POST', {
          adicionar: Object.keys(sent).filter((id) => sent[id]), remover: Object.keys(sent).filter((id) => !sent[id]),
        });
        // Falhou: as mudanças ficam guardadas e vão na próxima vez.
        if (!response.ok || !pending.current) return;
        const { favoritos }: { favoritos: string[] } = await response.json();
        const rest = Object.fromEntries(Object.entries(pending.current).filter(([id, on]) => sent[id] !== on));
        savePending(rest);
        save(apply(favoritos, rest));
        if (!Object.keys(rest).length) return;
      }
    } catch { /* sem internet: tenta na próxima mudança ou abertura */ } finally {
      syncing.current = false;
    }
  }, [call, save, savePending]);

  useEffect(() => { if (signedIn && loaded) sync(); }, [signedIn, loaded, sync]);

  // Saiu ou excluiu a conta: os favoritos dela não ficam para a próxima pessoa que usar o aparelho.
  useEffect(() => { if (left > 0) { savePending(null); save([]); } }, [left, save, savePending]);

  const toggle = useCallback((id: string) => {
    const on = !current.current.includes(id);
    save(on ? [...current.current, id] : current.current.filter((x) => x !== id));
    if (pending.current) savePending({ ...pending.current, [id]: on });
    if (signedIn) sync();
  }, [save, savePending, signedIn, sync]);

  return <Context.Provider value={{ ids, toggle }}>{children}</Context.Provider>;
}

export const useFavorites = () => useContext(Context);
