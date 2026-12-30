import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

const KEY = 'curtefoz:favoritos';
type Value = { ids: string[]; toggle: (id: string) => void };
const Context = createContext<Value>({ ids: [], toggle: () => {} });

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  const current = useRef<string[]>([]);
  const touched = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw || touched.current) return;
        current.current = JSON.parse(raw);
        setIds(current.current);
      })
      .catch(() => {});
  }, []);

  const toggle = useCallback((id: string) => {
    touched.current = true;
    const old = current.current;
    current.current = old.includes(id) ? old.filter((x) => x !== id) : [...old, id];
    setIds(current.current);
    AsyncStorage.setItem(KEY, JSON.stringify(current.current)).catch(() => {});
  }, []);

  return <Context.Provider value={{ ids, toggle }}>{children}</Context.Provider>;
}

export const useFavorites = () => useContext(Context);
