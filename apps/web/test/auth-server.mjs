// Login só para testes locais: imita o serviço de login do Amplify usando a mesma
// biblioteca (Better Auth, que já vem dentro do pacote da AWS). Nunca vai para produção.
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
createServer((request, response) => {
  if (request.headers.apikey !== 'hpk_v1.local') {
    response.writeHead(401, { 'Content-Type': 'application/json' });
    return response.end('{"code":"invalid_credential"}');
  }
  return handle(request, response);
}).listen(port, () => console.log(`login de teste na porta ${port}`));
