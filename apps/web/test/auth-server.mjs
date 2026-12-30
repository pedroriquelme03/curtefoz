// Login só para testes locais: imita o serviço de login do Amplify usando a mesma
// biblioteca (Better Auth, que já vem dentro do pacote da AWS). Nunca vai para produção.
import { createHmac, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import pg from 'pg';

const sdk = createRequire(createRequire(import.meta.url).resolve('@aws-amplifygen3/auth-js'));
const load = (name) => import(pathToFileURL(sdk.resolve(name)).href);
const { betterAuth } = await load('better-auth');
const { getMigrations } = await load('better-auth/db/migration');
const { toNodeHandler } = await load('better-auth/node');

const url = process.env.DATABASE_URL;
if (!url || !['localhost', '127.0.0.1'].includes(new URL(url).hostname)) throw new Error('use um banco local');
const port = Number(process.env.AUTH_PORT ?? 3200);
const setup = new pg.Client({ connectionString: url });
await setup.connect();
await setup.query('create schema if not exists auth');
await setup.end();

const options = {
  baseURL: `http://localhost:${port}`,
  basePath: '/auth',
  secret: 'segredo-somente-para-testes-locais-0000',
  database: new pg.Pool({ connectionString: url, options: '-c search_path=auth' }),
  emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 12 },
  advanced: { cookiePrefix: 'amplifygen3' },
  trustedOrigins: (process.env.APP_ORIGIN ?? 'http://localhost:3100').split(','),
  telemetry: { enabled: false },
};
await (await getMigrations(options)).runMigrations();
const auth = betterAuth(options);
const context = await auth.$context;

for (const [email, verified] of [['admin@teste.local', true], ['intruso@teste.local', true], ['naoverificado@teste.local', false]]) {
  if (await context.internalAdapter.findUserByEmail(email)) continue;
  const user = await context.internalAdapter.createUser({ email, name: email.split('@')[0], emailVerified: verified });
  await context.internalAdapter.linkAccount({
    userId: user.id, providerId: 'credential', accountId: user.id, password: await context.password.hash('senha-de-teste-123'),
  });
}

const handle = toNodeHandler(auth);

// --- Imita o "token mode" do Amplify e um Google/Apple de mentira, que aceita qualquer e-mail. ---
const parked = new Map();
const flows = new Map();
const revoked = [];
const read = async (request) => {
  let text = '';
  for await (const chunk of request) text += chunk;
  return text;
};
const reply = (response, status, body, headers = {}) => {
  response.writeHead(status, { 'Content-Type': 'application/json', ...headers });
  response.end(JSON.stringify(body));
};
const signed = (value) => encodeURIComponent(`${value}.${createHmac('sha256', options.secret).update(value).digest('base64')}`);

async function socialUser(provider, email) {
  const found = await context.internalAdapter.findUserByEmail(email, { includeAccounts: true });
  if (found) return found.accounts.some((a) => a.providerId === provider) ? found.user : null;
  const user = await context.internalAdapter.createUser({ email, name: 'Turista Teste', emailVerified: true });
  await context.internalAdapter.linkAccount({ userId: user.id, providerId: provider, accountId: `${provider}-${email}`, refreshToken: `rt-${email}` });
  return user;
}

createServer(async (request, response) => {
  const at = new URL(request.url, `http://localhost:${port}`);
  const jar = request.headers['x-amplifygen3-session'];

  if (at.pathname === '/falso/login') {
    const back = (query) => `/falso/volta?${new URLSearchParams({ state: at.searchParams.get('state'), ...query })}`;
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return response.end(`<h1>Login de teste: ${at.searchParams.get('provider')}</h1><p><a href="${back({ email: 'turista@teste.local' })}">Continuar</a></p><p><a href="${back({ erro: '1' })}">Cancelar</a></p>`);
  }
  if (at.pathname === '/falso/volta') {
    const flow = flows.get(at.searchParams.get('state'));
    if (!flow) return reply(response, 400, { code: 'INVALID_STATE' });
    const to = new URL(flow.callbackURL);
    if (at.searchParams.has('erro')) to.searchParams.set('error', 'access_denied');
    else {
      const id = randomBytes(16).toString('hex');
      parked.set(id, { state: at.searchParams.get('state'), provider: flow.provider, email: at.searchParams.get('email'), to: flow.callbackURL });
      to.searchParams.set('amplifygen3_resume', id);
    }
    response.writeHead(302, { Location: to.href });
    return response.end();
  }
  if (at.pathname === '/falso/revogar') { revoked.push(Object.fromEntries(new URLSearchParams(await read(request)))); return reply(response, 200, {}); }
  if (at.pathname === '/falso/revogados') return reply(response, 200, revoked);
  if (at.pathname === '/auth/admin/remove-user') {
    if (!/^AWS4-HMAC-SHA256 /.test(request.headers.authorization ?? '')) return reply(response, 401, { code: 'invalid_credential' });
    const { userId } = JSON.parse(await read(request));
    await options.database.query('delete from auth."user" where id = $1', [userId]);
    return reply(response, 200, { success: true });
  }

  if (request.headers.apikey !== 'hpk_v1.local') return reply(response, 401, { code: 'invalid_credential' });

  if (jar !== undefined && at.pathname === '/auth/sign-in/social') {
    if (!options.trustedOrigins.includes(request.headers.origin)) return reply(response, 403, { code: 'INVALID_ORIGIN' });
    const { provider, callbackURL } = JSON.parse(await read(request));
    if (!options.trustedOrigins.includes(new URL(callbackURL).origin)) return reply(response, 403, { code: 'INVALID_CALLBACK_URL' });
    const state = randomBytes(16).toString('hex');
    flows.set(state, { provider, callbackURL });
    return reply(response, 200, { url: `http://localhost:${port}/falso/login?provider=${provider}&state=${state}`, redirect: true },
      { 'X-AmplifyGen3-Set-Session': JSON.stringify([`amplifygen3.state=${state}; Max-Age=600; Path=/; HttpOnly`]) });
  }
  if (jar !== undefined && at.pathname === '/auth/token-mode/resume') {
    const { handle: id } = JSON.parse(await read(request));
    const flow = parked.get(id);
    parked.delete(id);
    if (!flow || !jar.includes(`amplifygen3.state=${flow.state}`)) return reply(response, 400, { code: 'INVALID_HANDLE' });
    const user = await socialUser(flow.provider, flow.email);
    if (!user) return reply(response, 200, { redirectTo: `${flow.to}&error=account_not_linked` });
    const session = await context.internalAdapter.createSession(user.id);
    return reply(response, 200, { redirectTo: flow.to },
      { 'X-AmplifyGen3-Set-Session': JSON.stringify(['amplifygen3.state=; Max-Age=0', `amplifygen3.session_token=${signed(session.token)}; Max-Age=604800; Path=/; HttpOnly`]) });
  }
  if (jar !== undefined && at.pathname === '/auth/refresh-token') return reply(response, 200, { refreshToken: 'rt-apple' });
  if (jar) request.headers.cookie = jar;
  return handle(request, response);
}).listen(port, () => console.log(`login de teste na porta ${port}`));
