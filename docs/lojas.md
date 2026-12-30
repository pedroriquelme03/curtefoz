# Publicar na App Store e no Google Play

Regras conferidas em 30/12/2026. As da Apple vieram das páginas oficiais; as do Google, de resumos de busca das páginas oficiais (confira no Play Console).

Antes de cada envio: `cd apps/mobile && npm run loja`. O build de produção também roda essa conferência e para se faltar algo.

## O que as lojas exigem e onde está

| Regra | Onde está |
| --- | --- |
| Excluir a conta dentro do app (Apple 5.1.1(v), Google) | Perfil → Excluir minha conta |
| Excluir a conta pela web, sem o app (Google) | `/excluir-conta` |
| Login da Apple quando há o do Google (Apple 4.8) | Perfil. No iPhone, o Google só aparece se o da Apple estiver ligado |
| Revogar o acesso da Apple ao excluir | `apps/web/src/lib/account.ts` |
| App utilizável sem conta (Apple 5.1.1(v)) | Só os favoritos na nuvem pedem login |
| Política de privacidade no app e na loja | `/privacidade` |
| Contato fácil (Apple 1.5) | `/ajuda` |
| Nada de "em breve" nem conteúdo fictício (Apple 2.1) | `npm run loja` acusa cadastros de exemplo e categorias vazias |
| Só as permissões necessárias | Nenhuma permissão sensível em `app.json` |
| Android 16 (API 36), Xcode 26 | Vem com o Expo SDK 58. Confira a imagem usada pelo EAS |

## 1. Contas de desenvolvedor

- **Apple Developer Program**: anual e pago.
- **Google Play Console**: taxa única. Conta **pessoal** nova precisa de um teste fechado com pelo menos 12 pessoas inscritas por 14 dias seguidos antes de publicar. Conta de empresa costuma ser dispensada, mas exige número D-U-N-S.

O identificador `br.com.curtefoz.app` não pode mudar depois do primeiro envio. Para trocar, edite `apps/mobile/app.json` antes.

## 2. Preencher os dados públicos

`apps/web/src/lib/legal.ts` (responsável, CNPJ se houver, e-mail) e o endereço do site em `apps/mobile/eas.json`. Peça a um advogado para revisar `/privacidade` e `/termos`.

## 3. Ligar o login

Pegue o endereço do backend com `aws amplifygen3 backend info --env production`. Repita para `preview` se for testar lá.

**Google** (console.cloud.google.com → APIs e serviços)

1. Tela de consentimento: externo, nome Curte Foz, links de privacidade e termos, escopos `email` e `profile`. Publique o app (fora do modo de teste).
2. Credenciais → ID do cliente OAuth → Aplicativo da Web. URI de redirecionamento: `<backend>/auth/callback/google`.

**Apple** (developer.apple.com → Certificates, Identifiers & Profiles)

1. App ID `br.com.curtefoz.app` com "Sign in with Apple".
2. Services ID `br.com.curtefoz.login`, ligado a esse App ID. Domínio: o do backend. Return URL: `<backend>/auth/callback/apple`.
3. Uma chave (Key) com "Sign in with Apple". Baixe o arquivo `.p8` (só dá para baixar uma vez) e guarde fora do repositório.

**Guardar os segredos** (em `apps/web`):

```
export APPLE_TEAM_ID=... APPLE_KEY_ID=... APPLE_CLIENT_ID=br.com.curtefoz.login
node scripts/apple-secret.mjs ~/AuthKey.p8 | aws amplifygen3 var set APPLE_CLIENT_SECRET --secret --scope BACKEND --env production
read -rs G; printf %s "$G" | aws amplifygen3 var set GOOGLE_CLIENT_SECRET --secret --scope BACKEND --env production

cat ~/AuthKey.p8 | aws amplifygen3 var set APPLE_PRIVATE_KEY --secret --env production
printf %s "$APPLE_TEAM_ID" | aws amplifygen3 var set APPLE_TEAM_ID --env production
printf %s "$APPLE_KEY_ID" | aws amplifygen3 var set APPLE_KEY_ID --env production
printf %s "$APPLE_CLIENT_ID" | aws amplifygen3 var set APPLE_CLIENT_ID --env production
printf %s google,apple | aws amplifygen3 var set LOGIN_PROVIDERS --env production
```

Depois tire os comentários do bloco de login em `apps/web/amplify.jsonc`, coloque o ID do Google e faça o deploy.

O segredo da Apple **vence em 180 dias**. Marque na agenda: gere de novo com o mesmo comando e faça outro deploy, ou o login da Apple para.

Para testar o login no Expo Go, use só no `preview`: `ALLOW_EXPO_GO=1`. Nunca em produção.

## 4. Formulários das lojas

**App Store Connect → Privacidade do app**

- Rastreamento: não.
- Nome, e-mail e ID do usuário: coletados, ligados à pessoa, para funcionalidade do app.
- Conteúdo do usuário → outros (favoritos): coletado, ligado à pessoa, para funcionalidade do app.
- Dados de uso → interação com o produto (contagem de cliques): coletado, **não** ligado à pessoa, para análise.

**Play Console → Segurança dos dados**

- Nome, e-mail, IDs de usuário: coletados, opcionais, para gerenciamento da conta.
- Atividade no app → outras ações (favoritos): coletada, opcional, funcionalidade do app. Interações no app (cliques): análise.
- Compartilhados: não. Criptografados em trânsito: sim. A pessoa pode pedir exclusão: sim.
- URL de exclusão: `https://<site>/excluir-conta`.
- Anúncios: não. Público-alvo: 18 anos ou mais, ou 13+ (veja abaixo).

**Classificação indicativa**: responda com o que o app tem hoje. Se listar bares ou casas noturnas, declare referência a álcool.

**Notas para o revisor (Apple)**, para colar:

> O app funciona sem login. A conta (Google ou Apple) é opcional e serve para guardar favoritos. Para excluir: Perfil → Excluir minha conta. Os links externos levam a serviços consumidos fora do app (hotéis, passeios, transporte); não há pagamento no app. A aba Roteiro monta uma sugestão automática no próprio aparelho e não usa inteligência artificial.

## 5. Pontos de atenção

- **"Parece só um site" (Apple 4.2)**: é o maior risco de um guia de links. Ajudam: conteúdo próprio e completo, favoritos, roteiro, uso sem internet. Destaque isso nas capturas de tela.
- **Quando a IA entrar no roteiro**: antes de enviar qualquer resposta, avisar qual empresa de IA recebe os dados e pedir permissão (Apple 5.1.2(i)); ter um botão de denunciar resposta dentro do app (Google); atualizar `/privacidade`, os formulários e as notas do revisor.
- **ECA Digital (Lei 15.211/2025)**: vale para apps dirigidos a menores ou que eles provavelmente usem. Um guia turístico geral tende a ficar fora das regras mais pesadas, mas confirme com um advogado. Marcar público 18+ no Google Play reduz a exposição.
- **Avaliações de usuários**: se um dia existirem, precisam de filtro, denúncia, bloqueio e contato (Apple 1.2).
- **Fotos e marcas**: use só imagens com direito de uso e nomes de parceiros que autorizaram.

## 6. Enviar

```
cd apps/mobile
npx eas-cli login
npx eas-cli build --profile production --platform all
npx eas-cli submit --platform all
```
