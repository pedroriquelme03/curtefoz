import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { demoCatalog, searchItems, type Catalog, type Category, type Item } from './data';

/**
 * Endereço do servidor (apps/web). Sem ele, o app usa o catálogo de demonstração.
 * No PWA é "/": app e servidor ficam no mesmo endereço, e API vira ''.
 */
const server = process.env.EXPO_PUBLIC_API_URL;
export const LIVE = !!server;
export const API = (server ?? '').replace(/\/+$/, '');
const KEY = 'curtefoz:catalogo:v1';
const TIMEOUT = 20_000; // o banco dorme sem uso e leva alguns segundos para acordar

type Status = 'loading' | 'ready' | 'error';
type Value = Catalog & {
  status: Status;
  retry: () => void;
  getCategory: (id?: string) => Category | undefined;
  getItem: (id?: string) => Item | undefined;
  byCategory: (id: string) => Item[];
  search: (query: string) => Item[];
};

type ApiItem = Omit<Item, 'image' | 'site'> & { image: string | null };

// Já vem dentro do app, por ser a foto da home.
const bundled: Record<string, number> = { 'cataratas-do-iguacu': require('../assets/hero-cataratas.jpg') };

const fromApi = (data: { categories: Category[]; items: ApiItem[] }): Catalog => ({
  categories: data.categories,
  items: data.items.map((i) => ({
    ...i,
    image: i.image ? { uri: i.image.startsWith('/') ? `${API}${i.image}` : i.image } : bundled[i.id],
  })),
});

async function download() {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT);
  try {
    const response = await fetch(`${API}/api/catalog`, { signal: abort.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const raw = await response.text();
    const catalog = fromApi(JSON.parse(raw));
    AsyncStorage.setItem(KEY, raw).catch(() => {});
    return catalog;
  } finally {
    clearTimeout(timer);
  }
}

const Context = createContext<Value | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState<Catalog | undefined>(LIVE ? undefined : demoCatalog);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!LIVE) return;
    let active = true;
    let fresh = false;
    setFailed(false);
    // A cópia salva aparece na hora; a do servidor substitui quando chegar.
    AsyncStorage.getItem(KEY)
      .then((raw) => { if (raw && active && !fresh) setCatalog(fromApi(JSON.parse(raw))); })
      .catch(() => {});
    download()
      .then((next) => { fresh = true; if (active) setCatalog(next); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  const value = useMemo<Value>(() => {
    const data = catalog ?? { categories: [], items: [] };
    return {
      ...data,
      status: catalog ? 'ready' : failed ? 'error' : 'loading',
      retry,
      getCategory: (id) => data.categories.find((c) => c.id === id),
      getItem: (id) => data.items.find((i) => i.id === id),
      byCategory: (id) => data.items.filter((i) => i.category === id),
      search: (query) => searchItems(data, query),
    };
  }, [catalog, failed, retry]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useCatalog() {
  const value = useContext(Context);
  if (!value) throw new Error('useCatalog precisa do CatalogProvider');
  return value;
}

/** Endereço que o botão de contato abre: o link rastreado do servidor ou, na demonstração, o site com UTM. */
export function outboundUrl(item: Item): string | undefined {
  if (!item.contact) return undefined;
  if (LIVE) return `${API}/r/${item.id}?p=${Platform.OS}`;
  if (!item.site) return undefined;
  return `${item.site}?utm_source=curtefoz&utm_medium=app&utm_campaign=${item.category}&utm_content=${item.id}`;
}

/** Rota no Google Maps, também pelo link rastreado quando há servidor. */
export function mapUrl(item: Item): string | undefined {
  if (!item.location) return undefined;
  if (LIVE) return `${API}/r/${item.id}?d=mapa&p=${Platform.OS}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(item.location)}`;
}
