// Confere o que faria o app ser barrado nas lojas. Rode com "npm run loja" antes de cada envio.
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const problems = [];
const check = (ok, text) => { if (!ok) problems.push(text); };

const url = JSON.parse(read('eas.json')).build.production.env.EXPO_PUBLIC_API_URL.replace(/\/+$/, '');
check(/^https:\/\//.test(url), 'eas.json: coloque em production.env.EXPO_PUBLIC_API_URL o endereço https do site. Sem ele, o app sai em modo demonstração.');

const legal = read('../web/src/lib/legal.ts');
check(/owner: '[^']+'/.test(legal), 'apps/web/src/lib/legal.ts: preencha "owner" (responsável pelo app).');
check(/email: '[^'@]+@[^']+'/.test(legal), 'apps/web/src/lib/legal.ts: preencha "email" (contato público).');

if (/^https:\/\//.test(url)) {
  const get = (path) => fetch(url + path, { signal: AbortSignal.timeout(20_000) }).catch(() => undefined);
  for (const path of ['/privacidade', '/termos', '/ajuda', '/excluir-conta']) {
    const page = await get(path);
    const text = page?.ok ? await page.text() : '';
    check(text, `${url}${path} não abriu.`);
    check(!text.includes('a preencher]'), `${url}${path} ainda tem dados a preencher: publique o site de novo.`);
  }
  const catalog = await (await get('/api/catalog'))?.json().catch(() => undefined);
  const items = catalog?.items ?? [];
  check(items.length > 0, 'O catálogo publicado está vazio ou fora do ar.');
  const samples = items.filter((i) => i.sample).map((i) => i.name);
  check(!samples.length, `Cadastros fictícios publicados, tire do ar no painel: ${samples.join(', ')}.`);
  const empty = (catalog?.categories ?? []).filter((c) => !items.some((i) => i.category === c.id)).map((c) => c.label);
  check(!empty.length, `Categorias sem nenhum lugar publicado: ${empty.join(', ')}.`);
  const account = await (await get('/api/conta'))?.json().catch(() => undefined);
  const providers = account?.providers ?? [];
  check(!providers.includes('google') || providers.includes('apple'), 'Login com Google ligado sem o da Apple: a App Store recusa.');
  if (!providers.length) console.log('Aviso: nenhum login ligado. O app pode ir para a loja assim, sem conta.');
}

if (problems.length) {
  console.log(`Falta resolver (${problems.length}):\n${problems.map((p) => `- ${p}`).join('\n')}`);
  process.exit(1);
}
console.log('Tudo certo para enviar. Falta só o que é feito nos sites das lojas (docs/lojas.md).');
