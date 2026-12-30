# Curte Foz

Portal de Foz do Iguaçu: conecta turistas a atrativos, restaurantes, hotéis, guias, taxistas e motoristas privados.

## Rodar no celular (Expo Go)

Precisa do Node.js 22+ no computador e do Expo Go (SDK 58) no celular, os dois na mesma rede Wi-Fi.

```
cd apps/mobile
npm install
npx expo start
```

Leia o QR code com a câmera (iPhone) ou com o Expo Go (Android). Se não conectar, use `npx expo start --tunnel`.

Sem configuração, o app abre em modo demonstração. Para usar o servidor, copie `.env.example` para `.env.local`, coloque o endereço publicado e rode `npx expo start -c`.

## Servidor (`apps/web`)

Next.js com Postgres:

- `GET /api/catalog`: categorias e cadastros publicados. O telefone do parceiro nunca aparece aqui.
- `/admin`: painel de cadastros, fotos e relatório de cliques.
- `GET /img/:id`: foto enviada pelo painel.
- `GET /r/:id`: conta o clique e redireciona para o site (com UTM) ou para o WhatsApp. Não guarda IP nem dados do turista.

Rodar localmente, com um Postgres no computador:

```
cd apps/web
npm install
export DATABASE_URL=postgres://postgres:senha@localhost:5432/curtefoz
npm run db:local
npm run dev
```

O painel também precisa de um serviço de login. Para testar no computador, há um de mentira, só local:

```
# em outro terminal, com a mesma DATABASE_URL
APP_ORIGIN=http://localhost:3000 node test/auth-server.mjs

# no terminal do site, antes do npm run dev
psql "$DATABASE_URL" -c "insert into public.admins (email) values ('admin@teste.local') on conflict do nothing"
export AMPLIFY_BACKEND_URL=http://localhost:3200 AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local
```

Entre com `admin@teste.local` e `senha-de-teste-123`.

### PWA

O mesmo app do celular, instalável pelo navegador e servido em `/` por este site. Depois de mudar algo em `apps/mobile`, gere de novo e faça commit do resultado:

```
cd apps/web
npm run pwa
```

O script escreve em `src/app/app.html/html.ts` e em `public/` (`sw.js`, `manifest.webmanifest`, `_expo/`, `assets/`, `pwa/`). Não edite esses arquivos à mão.

Testes, com o servidor e o login de teste rodando: `BASE_URL=http://localhost:3000 npm test`. Os da conta do turista pedem que o site suba também com:

```
export LOGIN_PROVIDERS=google,apple APPLE_CLIENT_ID=teste APPLE_TEAM_ID=T APPLE_KEY_ID=K APPLE_REVOKE_URL=http://localhost:3200/falso/revogar
export APPLE_PRIVATE_KEY="$(openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256)"
```

### Conta do turista

Opcional, com Google ou Apple, só para guardar favoritos. Fica desligada até `LOGIN_PROVIDERS` ser definida. Como ligar, e tudo o que a App Store e o Google Play pedem: [docs/lojas.md](docs/lojas.md).

- `GET /entrar`: começa o login e devolve a pessoa ao site ou ao app.
- `/api/conta`: quem está logado (`GET`) e exclusão da conta (`DELETE`).
- `/privacidade`, `/termos`, `/ajuda`, `/excluir-conta`: páginas públicas.

### Publicar na AWS Amplify (Gen 3)

Precisa do Node.js 24 e da versão mais recente do AWS CLI v2. Na raiz do repositório:

```
aws login
aws configure set region us-east-1
aws amplifygen3 deploy --filter apps/web
```

O deploy cria o app e o banco e aplica `migrations/`. Para carregar os cadastros de exemplo no ambiente de preview:

```
cd apps/web
aws amplifygen3 backend seed --file seed.sql --env preview
```

Os comandos `backend seed` e `db query` precisam do Docker (ou Finch) aberto, ou do `psql` 16+ indicado com `--psql /caminho/do/psql`.

### Dar acesso ao painel

Não existe cadastro público. Cada pessoa precisa de duas coisas: uma conta e o e-mail (em minúsculas) na lista de administradores. A senha tem no mínimo 12 caracteres.

```
read -rs SENHA
printf %s "$SENHA" | aws amplifygen3 backend user create --email pessoa@exemplo.com --email-verified --env preview
aws amplifygen3 db query "insert into public.admins (email) values ('pessoa@exemplo.com')" --env preview
```

Depois entre em `https://<endereço do site>/admin`. Para tirar o acesso, na hora:

```
aws amplifygen3 db query "delete from public.admins where email = 'pessoa@exemplo.com'" --env preview
```

As fotos são reduzidas no navegador (até 1600 px) e ficam no próprio Postgres. Se o catálogo passar de alguns milhares de fotos, vale mover para o S3.

Mudança no banco é sempre um arquivo novo em `migrations/`; nunca edite um já publicado.

## Onde mexer

- `apps/mobile/src/theme.ts`: cores (60% branco, 30% verde, 10% amarelo) e fontes
- `apps/mobile/src/data.ts`: catálogo do modo demonstração
- `apps/mobile/src/catalog.tsx`: conexão com o servidor
- `apps/mobile/src/trip.ts`: perguntas e regras do chat de roteiro. A IA entra no lugar de `preview()`, recebendo um `TripRequest`; testes com `npm test`
- `apps/mobile/src/app/`: telas

Os cadastros com `sample: true` são fictícios. A foto `hero-cataratas.jpg` é do Pexels (licença Pexels, foto 31833569).

Fotos ilustrativas do Unsplash (licença Unsplash), em `apps/mobile/assets/` e `apps/web/public/listings/`:

- `brasa-da-fronteira.jpg`: photo-1544025162-d76694265947
- `cantina-tres-rios.jpg`: photo-1621996346565-e3dbc646d9a9
- `sabor-do-levante.jpg`: photo-1555939594-58d7cb561ad1
- `resort-mata-verde.jpg`: photo-1566073771259-6a8506099945
- `hotel-avenida-foz.jpg`: photo-1611892440504-42a792e24d32
- `casa-das-palmeiras.jpg`: photo-1568605114967-8130f3a36994
- `emporio-da-mata.jpg`: photo-1528698827591-e19ccd7bc23d
