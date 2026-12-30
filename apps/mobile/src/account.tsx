import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { API, LIVE } from '@/catalog';

export type Provider = 'google' | 'apple';
type User = { name: string; email: string };
type Status = 'loading' | 'ready' | 'offline';
type Value = {
  /** Existe um servidor com login ligado. Sem isso, nada de conta aparece no app. */
  available: boolean;
  status: Status;
  user: User | null;
  providers: Provider[];
  busy: boolean;
  error?: string;
  /** Aumenta quando a pessoa sai ou exclui a conta: hora de limpar os dados dela no aparelho. */
  left: number;
  signIn: (provider: Provider, back?: '/perfil' | '/conta/excluir') => Promise<void>;
  signOut: () => Promise<void>;
  remove: () => Promise<boolean>;
  /** Chamada à API já identificada. */
  call: (path: string, method: 'POST' | 'DELETE', body?: object) => Promise<Response>;
};

const KEY = 'curtefoz.sessao';
const native = Platform.OS !== 'web';
const Context = createContext<Value | null>(null);

const MESSAGES: Record<string, string> = {
  login: 'Não foi possível entrar agora. Tente de novo.',
  'outra-conta': 'Este e-mail já tem conta por outra forma de login. Entre do mesmo jeito que da primeira vez.',
};
const base64url = (b64: string) => b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export function AccountProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [left, setLeft] = useState(0);
  // Nos apps a sessão fica no cofre do aparelho; no site, em um cookie que o JavaScript não lê.
  const session = useRef<string | null>(null);

  const request = useCallback((path: string, method: string, body?: object) => {
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 15_000);
    return fetch(`${API}${path}`, {
      method, signal: abort.signal,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(session.current ? { Authorization: `Bearer ${session.current}` } : {}),
      },
      body: body && JSON.stringify(body),
    }).finally(() => clearTimeout(timer));
  }, []);

  const store = useCallback(async (value: string | null) => {
    session.current = value;
    if (!native) return;
    if (value) await SecureStore.setItemAsync(KEY, value);
    else await SecureStore.deleteItemAsync(KEY);
  }, []);

  const load = useCallback(async () => {
    try {
      const response = await request('/api/conta', 'GET');
      if (!response.ok) throw new Error(String(response.status));
      const data: { user: User | null; providers: Provider[] } = await response.json();
      if (!data.user && session.current) await store(null).catch(() => {});
      setUser(data.user);
      setProviders(data.providers);
      setStatus('ready');
    } catch {
      setStatus('offline');
    }
  }, [request, store]);

  useEffect(() => {
    if (!LIVE) return;
    if (!native) {
      // O app.html tira o ?erro= do endereço antes de o app abrir e guarda aqui.
      setError(MESSAGES[(window as unknown as { loginError?: string }).loginError ?? '']);
      load();
      return;
    }
    SecureStore.getItemAsync(KEY).then((v) => { session.current = v; }).catch(() => {}).then(load);
  }, [load]);

  const signIn: Value['signIn'] = useCallback(async (provider, back = '/perfil') => {
    setError(undefined);
    if (!native) {
      window.location.assign(`${API}/entrar?${new URLSearchParams({ provedor: provider, voltar: back })}`);
      return;
    }
    setBusy(true);
    try {
      const app = Linking.createURL('entrar');
      const verifier = base64url(btoa(String.fromCharCode(...Crypto.getRandomBytes(32))));
      const challenge = base64url(await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, { encoding: Crypto.CryptoEncoding.BASE64 }));
      const query = [['provedor', provider], ['app', app], ['desafio', challenge]].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
      const result = await WebBrowser.openAuthSessionAsync(`${API}/entrar?${query}`, app);
      if (result.type !== 'success') return; // a pessoa fechou a janela
      const params = Linking.parse(result.url).queryParams ?? {};
      if (params.erro === 'cancelado') return;
      if (typeof params.codigo !== 'string') { setError(MESSAGES[String(params.erro)] ?? MESSAGES.login); return; }
      const response = await request('/api/conta/trocar', 'POST', { codigo: params.codigo, verificador: verifier });
      if (!response.ok) throw new Error(String(response.status));
      await store((await response.json()).sessao);
      await load();
    } catch {
      setError(MESSAGES.login);
    } finally {
      setBusy(false);
    }
  }, [load, request, store]);

  const forget = useCallback(async () => {
    await store(null).catch(() => {});
    setUser(null);
    setLeft((n) => n + 1);
  }, [store]);

  const signOut = useCallback(async () => {
    setBusy(true);
    setError(undefined);
    try {
      const response = await request('/api/conta/sair', 'POST', {});
      if (!response.ok) throw new Error(String(response.status));
      await forget();
    } catch {
      setError('Sem conexão. Não foi possível sair agora.');
    } finally {
      setBusy(false);
    }
  }, [forget, request]);

  const remove = useCallback(async () => {
    setBusy(true);
    setError(undefined);
    try {
      const response = await request('/api/conta', 'DELETE');
      if (response.status === 401) {
        await store(null).catch(() => {});
        setUser(null);
        setError('Seu acesso venceu. Entre de novo para excluir a conta.');
        return false;
      }
      if (!response.ok) throw new Error(String(response.status));
      await forget();
      return true;
    } catch {
      setError('A conta não foi excluída. Confira a internet e tente de novo.');
      return false;
    } finally {
      setBusy(false);
    }
  }, [forget, request, store]);

  // A Apple exige o login dela sempre que houver o do Google.
  const offered = Platform.OS === 'ios' && !providers.includes('apple') ? [] : providers;
  return (
    <Context.Provider value={{ available: LIVE && (offered.length > 0 || !!user), status, user, providers: offered, busy, error, left, signIn, signOut, remove, call: request }}>
      {children}
    </Context.Provider>
  );
}

export function useAccount() {
  const value = useContext(Context);
  if (!value) throw new Error('useAccount precisa do AccountProvider');
  return value;
}

/** Páginas públicas do site (privacidade, termos, ajuda), abertas sem sair do app. */
export function openPage(path: '/privacidade' | '/termos' | '/ajuda') {
  if (native) WebBrowser.openBrowserAsync(`${API}${path}`).catch(() => {});
  else window.open(path, '_blank', 'noopener');
}
