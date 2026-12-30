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
- `GET /r/:id`: conta o clique e redireciona para o site (com UTM) ou para o WhatsApp. Não guarda IP nem dados do turista.

Rodar localmente, com um Postgres no computador:

```
cd apps/web
npm install
export DATABASE_URL=postgres://postgres:senha@localhost:5432/curtefoz
npm run db:local
npm run dev
```

Testes, com o servidor rodando e a mesma `DATABASE_URL`: `npm test`.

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
aws amplifygen3 db query --file seed.sql --env preview
```

Mudança no banco é sempre um arquivo novo em `migrations/`; nunca edite um já publicado.

### Ver os cliques

```
aws amplifygen3 db query "select listing_id, channel, count(*) from public.link_clicks where created_at > now() - interval '30 days' group by 1, 2 order by 3 desc" --env preview
```

## Onde mexer

- `apps/mobile/src/theme.ts`: cores (60% branco, 30% verde, 10% amarelo) e fontes
- `apps/mobile/src/data.ts`: catálogo do modo demonstração
- `apps/mobile/src/catalog.tsx`: conexão com o servidor
- `apps/mobile/src/app/`: telas

Os cadastros com `sample: true` são fictícios. A foto `hero-cataratas.jpg` foi recortada do layout de referência e é provisória: troque por uma com direito de uso antes de publicar.

Fotos ilustrativas do Unsplash (licença Unsplash), em `apps/mobile/assets/` e `apps/web/public/listings/`:

- `brasa-da-fronteira.jpg`: photo-1544025162-d76694265947
- `cantina-tres-rios.jpg`: photo-1621996346565-e3dbc646d9a9
- `sabor-do-levante.jpg`: photo-1555939594-58d7cb561ad1
- `resort-mata-verde.jpg`: photo-1566073771259-6a8506099945
- `hotel-avenida-foz.jpg`: photo-1611892440504-42a792e24d32
- `emporio-da-mata.jpg`: photo-1528698827591-e19ccd7bc23d
