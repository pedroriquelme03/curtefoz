/** Páginas do site para onde o login pode voltar. */
export const RETURNS = ['/perfil', '/conta/excluir'] as const;

export type Flow = { app?: string; challenge: string; page: string };

/** Só o nosso app recebe o login. O Expo Go usa exp://, aceito apenas em teste (ALLOW_EXPO_GO=1). */
export function appReturn(value: string | null) {
  if (value === 'curtefoz://entrar') return value;
  return process.env.ALLOW_EXPO_GO === '1' && value && /^exp:\/\/[\w.:-]+\/--\/entrar$/.test(value) ? value : undefined;
}

export function backTo(flow: Flow, params: Record<string, string>, cookies: string[] = []) {
  const query = new URLSearchParams(params).toString();
  const headers = new Headers({ Location: `${flow.app ?? flow.page}${query && `?${query}`}`, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
  for (const c of cookies) headers.append('Set-Cookie', c);
  return new Response(null, { status: 302, headers });
}
