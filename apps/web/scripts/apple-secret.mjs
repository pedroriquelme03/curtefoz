// Gera o "client secret" da Apple, que vence em 180 dias (o máximo que a Apple aceita).
// Uso: APPLE_TEAM_ID=... APPLE_KEY_ID=... APPLE_CLIENT_ID=... node scripts/apple-secret.mjs caminho/AuthKey.p8
import { sign } from 'node:crypto';
import { readFileSync } from 'node:fs';

const { APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_CLIENT_ID } = process.env;
const file = process.argv[2];
if (!file || !APPLE_TEAM_ID || !APPLE_KEY_ID || !APPLE_CLIENT_ID) {
  console.error('Uso: APPLE_TEAM_ID=... APPLE_KEY_ID=... APPLE_CLIENT_ID=... node scripts/apple-secret.mjs caminho/AuthKey.p8');
  process.exit(1);
}
const now = Math.floor(Date.now() / 1000);
const exp = now + 180 * 24 * 60 * 60;
const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const unsigned = `${part({ alg: 'ES256', kid: APPLE_KEY_ID })}.${part({ iss: APPLE_TEAM_ID, iat: now, exp, aud: 'https://appleid.apple.com', sub: APPLE_CLIENT_ID })}`;
const signature = sign('sha256', Buffer.from(unsigned), { key: readFileSync(file), dsaEncoding: 'ieee-p1363' });
process.stdout.write(`${unsigned}.${signature.toString('base64url')}`);
console.error(`\nVence em ${new Date(exp * 1000).toLocaleDateString('pt-BR')}. Gere outro antes disso.`);
