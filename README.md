# CRM Imobiliário

Base do CRM imobiliário do Jorge — monorepo **Vue 3 + TypeScript** no front,
**Hono.js + TypeScript** na API e **Cloudflare D1 (SQLite) + Drizzle ORM**
como banco de dados.

> ⚠️ Os dados que acompanham o projeto são **de demonstração** (nomes, telefones
> e imóveis fictícios), só para a base nascer navegável. Nenhum dado real foi
> incluído.

## Stack

| Camada | Tecnologia |
| --- | --- |
| Front (`apps/web`) | Vue 3 + TypeScript + Vite, Vue Router, Pinia, Tailwind CSS v4, **shadcn-vue oficial** (componentes reais do registry em `src/components/ui`, base `reka-ui`, toasts `vue-sonner`), fonte Inter, lucide-vue-next |
| API (`apps/api`) | Hono.js + TypeScript rodando no Cloudflare Workers, validação com Zod, CORS restrito, headers de segurança, lockout de login |
| Banco (`apps/api`) | Cloudflare D1 (SQLite) + Drizzle ORM — local via `wrangler dev --local`, remoto no Workers |
| Compartilhado (`packages/shared`) | Tipos e schemas Zod de `Lead`, `Client`, `Property`, `Deal` e `Visit`, usados pelo front e pelo back |

**Convenção de nomes:** todo o código, as tabelas e as colunas do banco estão
em **inglês** (`users`, `properties`, `deals`, `visits`, `name`, `password_hash`,
`role`, `scheduled_at`…). Só a **interface** continua em pt-BR: rótulos,
mensagens e valores exibidos ao usuário. Os valores de enum guardados no
banco também são em inglês (`new`, `in_progress`, `available`, `scheduled`…),
com o rótulo pt-BR nos mapas `*_LABEL` de `packages/shared`.

A linguagem é o **TypeScript nas duas pontas**: os mesmos tipos e schemas
vivem em `packages/shared` e são reaproveitados pelo Vue e pelo Hono, sem
reescrever nada. O front fala com a API por `fetch` (`/api/*`, com proxy do
Vite para `http://localhost:3001` em dev; em produção usa `VITE_API_URL`
apontando para o Worker — ver "Deploy na Cloudflare") — os stores Pinia
não usam mais seed local: criar, editar, excluir, mover no funil e
agendar visita chamam a API e só então atualizam a tela. Se a API estiver
fora do ar, as telas mostram o erro e um botão "Tentar novamente" em vez
de mostrar dados falsos.

## Estrutura

```
crm-imobiliario/
├── package.json            # npm workspaces (apps/*, packages/*)
├── packages/shared/src/    # tipos + schemas Zod + dados de demonstração (seed)
├── apps/web/               # front Vue 3
│   ├── components.json     # config do shadcn-vue (estilo reka-nova, base zinc, fonte Inter)
│   └── src/
│       ├── components/ui/  # componentes OFICIAIS shadcn-vue (button, input, card, badge,
│       │                   # dialog, alert-dialog, select, table, textarea, alert, avatar,
│       │                   # dropdown-menu, separator, skeleton, tabs, switch, checkbox, sonner)
│       ├── components/ApiAlert.vue  # skeleton de loading / erro da API com retry
│       ├── components/FilterSelect.vue  # wrapper do Select oficial para filtros
│       ├── lib/api.ts      # cliente fetch da API Hono
│       ├── views/          # Dashboard, Leads, Properties, Funnel, Agenda, Login, Setup
│       ├── stores/         # Pinia (leads, properties, deals, visits, auth) — via API
│       └── router/         # Vue Router (rotas em inglês; /imoveis, /funil e /agenda redirecionam)
└── apps/api/               # API Hono (Cloudflare Workers + D1)
    ├── wrangler.toml       # Worker + binding D1
    ├── drizzle.config.ts   # config do drizzle-kit
    ├── drizzle/
    │   ├── migrations/0001_init.sql  # tabelas leads, imoveis, negociacoes, visitas
    │   ├── migrations/0002_usuarios.sql  # tabela usuarios (auth)
    │   ├── migrations/0003_english_names.sql  # renomeia tudo para inglês (preserva dados)
    │   └── seed.sql        # dados de demonstração (mesmos do shared)
    └── src/
        ├── index.ts        # entrada do Worker (export default app)
        ├── app.ts          # rotas REST /api/* + CORS + headers de segurança + auth
        ├── auth.ts         # PBKDF2 + JWT + lockout de login
        └── db/
            ├── schema.ts       # tabelas Drizzle (espelham @crm/shared)
            └── repository.ts   # CRUD com Drizzle + D1
```

## Como rodar (local, com D1 local — sem login na Cloudflare)

```bash
# na raiz do projeto
npm install

# 1) criar as tabelas no D1 local e carregar o seed de demonstração
#    (só precisa na primeira vez; o estado local fica em apps/api/.wrangler/)
npm run db:migrate:local --workspace=@crm/api
npm run db:seed:local --workspace=@crm/api

# 2) API Hono + D1 local (http://localhost:3001)
npm run dev:api

# 3) front Vue (http://localhost:5173) — em outro terminal
npm run dev:web
```

Build de tudo:

```bash
npm run build
```

## Banco de dados — Cloudflare D1

- **Local:** o `wrangler dev --local` usa um SQLite local em
  `apps/api/.wrangler/state/` (ignorado pelo git). Nada sai da máquina.
- **Migrations:** ficam em `apps/api/drizzle/migrations/`. Para criar uma nova
  depois de mudar `src/db/schema.ts`: `npm run db:generate --workspace=@crm/api`
  e depois `npm run db:migrate:local --workspace=@crm/api`.
- **Tabelas (todas em inglês):** `users` (name, email, password_hash, role
  `admin`/`agent`, active, failed_attempts, locked_until, created_at,
  updated_at), `leads` (name, phone, email, source, interest `buy`/`rent`,
  min_price, max_price, status, property_id, notes, created_at, updated_at),
  `properties` (code, type, purpose `sale`/`rent`/`seasonal`, price, bedrooms,
  bathrooms, parking_spaces, area, land_area, neighborhood, city, state,
  zip_code, financing, exchange, status, description, photos, owner_id,
  created_at, updated_at), `deals` (lead_id, property_id, stage, value, notes,
  created_at, updated_at), `visits` (lead_id, property_id, scheduled_at,
  status, notes, created_at).
- **Migration 0003** (`0003_english_names.sql`) renomeou as tabelas e colunas
  de português para inglês com `ALTER TABLE ... RENAME TO / RENAME COLUMN` e
  mapeou os valores de enum guardados (`novo`→`new`, `apartamento`→`apartment`,
  `agendada`→`scheduled`…) — **sem dropar nada**: os dados de demonstração
  (6 leads, 6 properties, 5 deals, 4 visits) e o usuário admin já criado
  sobreviveram à migração no D1 remoto.
- **Valores:** o `shared` define valores em **reais** como número (ex.:
  `480000`), não em centavos — o D1 guarda `price`/`value` como REAL. Datas
  são texto ISO 8601 e booleanos são INTEGER 0/1 (o SQLite não tem booleano).

### Banco remoto — já criado

D1 `crm-imobiliario` (uuid `04c2f5b0-8bb2-4c7f-93f8-ee8a9c12af75`), conta
Desenvolvimento@wc4.com.br. As migrations foram aplicadas via API do
Cloudflare (ver `scripts/d1-remote.mjs`, helper local fora do deploy) e o
seed de demonstração já está carregado. Para aplicar uma migration nova no
remoto sem `wrangler login`, rode o SQL do arquivo com o helper; localmente,
`npm run db:migrate:local --workspace=@crm/api`.

## Deploy na Cloudflare (automático)

O deploy automático é **nativo da Cloudflare (Workers Builds + Pages)**:
cada push na branch `main` dispara o deploy só do que mudou — a API quando
muda `apps/api/**` ou `packages/shared/**`, o front quando muda
`apps/web/**` ou `packages/shared/**`. Os arquivos em
`.github/workflows/` (`deploy-api.yml` e `deploy-web.yml`) existem só
localmente e são redundantes — não são usados.

### Os 3 recursos a criar

| # | Recurso | Nome | O quê |
| --- | --- | --- | --- |
| 1 | **D1 database** | `crm-imobiliario` | O banco SQLite gerenciado (tabelas leads, imóveis, negociações, visitas) |
| 2 | **Worker** | `crm-imobiliario-api` | A API Hono (`apps/api`, `wrangler.toml` já existe com esse nome) |
| 3 | **Pages** | `crm-imobiliario-web` | O front Vue (`apps/web`), publicado como site estático |

Resposta curta à dúvida "Workers, Pages ou D1?": **os três** — o D1 é o
banco, o Worker é a API e o Pages é o site do front. Eles se completam,
não se substituem.

### Ordem de criação

**1. D1 primeiro** (o Worker depende dele):

```bash
npx wrangler login
npx wrangler d1 create crm-imobiliario
# copiar o `database_id` devolvido e colar em apps/api/wrangler.toml
# (no lugar de 00000000-0000-0000-0000-000000000000) e fazer push
npm run db:migrate:remote --workspace=@crm/api
npm run db:seed:remote --workspace=@crm/api   # só na primeira vez
```

**2. Worker depois** — o primeiro deploy da API pode ser manual ou já
pelo GitHub Actions (ver secrets abaixo). Manual:

```bash
npm run deploy --workspace=@crm/api
# anote a URL devolvida, ex.:
# https://crm-imobiliario-api.<seu-subdominio>.workers.dev
```

**3. Front por último** — com a URL do Worker em mãos, configure a
variável do GitHub (abaixo) e faça push: o workflow `deploy-web.yml`
sobe o front no Pages `crm-imobiliario-web` e devolve a URL dele, ex.:
`https://crm-imobiliario-web.pages.dev`.

### Ligar as duas pontas

Depois que as duas URLs existirem, elas precisam se conhecer — são os
dois ajustes que fecham o deploy:

1. **No Worker, apontar para o front:** trocar `FRONT_URL` em
   `apps/api/wrangler.toml` (hoje `http://localhost:5173`) pela URL do
   Pages (`https://crm-imobiliario-web.pages.dev`), fazer push e
   aguardar o deploy automático da API. Sem isso o navegador bloqueia
   as chamadas do front (CORS).
2. **No front, apontar para o Worker:** a variável `VITE_API_URL`
   (ver `apps/web/.env.example`) já é lida pelo cliente HTTP
   (`apps/web/src/lib/api.ts`). No deploy automático ela vem de
   `vars.VITE_API_URL` no GitHub — sem ela o build usa o placeholder
   do workflow, que não é uma URL real.

### Secrets e variáveis no GitHub

Repositório > Settings > Secrets and variables > Actions:

| Nome | Tipo | Para quê |
| --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | Secret | Token da Cloudflare (criar em https://dash.cloudflare.com/profile/api-tokens, com permissões Workers Edit, D1 Edit e Pages Edit). Usado pelos dois workflows. |
| `CLOUDFLARE_ACCOUNT_ID` | Secret | ID da conta Cloudflare (no dashboard ou em `npx wrangler whoami`). Usado pelos dois workflows. |
| `VITE_API_URL` | Variable | URL pública do Worker, sem barra no final, ex.: `https://crm-imobiliario-api.<seu-subdominio>.workers.dev`. Só o workflow do front usa. |

O que o automático **não** faz sozinho (precisa do Jorge, uma vez):
criar o D1 remoto e colar o `database_id` no `wrangler.toml`, criar o
token e os secrets/vars acima no GitHub, e o seed remoto (só na primeira
vez). Depois disso, todo push na `main` publica sozinho — e o workflow
da API sempre roda a migration do D1 remoto **antes** do deploy do
Worker, para a API nova nunca subir sem as tabelas.

## API (Hono)

Base local: `http://localhost:3001`

| Rota | Descrição |
| --- | --- |
| `GET /api/health` | Saúde da API (inclui `db: "d1"` ou `"missing"`) — pública |
| `GET/POST /api/leads` · `GET/PATCH/DELETE /api/leads/:id` | Leads (filtros `?status=&source=&search=`, valores do enum) |
| `GET/POST /api/properties` · `GET/PATCH/DELETE /api/properties/:id` | Imóveis (filtros `?purpose=&type=&status=`) |
| `GET/POST/PATCH /api/deals` · `GET /api/deals?stage=` | Negociações (funil) |
| `GET/POST/PATCH /api/visits` · `GET /api/visits?status=` | Visitas |
| `GET/POST/PATCH /api/users` | Usuários — só `admin` (ver Autenticação) |

As rotas antigas em português (`/api/imoveis`, `/api/negociacoes`,
`/api/visitas`, `/api/usuarios`) **não existem mais** e respondem 404.
Erros usam a chave `error` (ex.: `{ "error": "Não autenticado" }`).

Sem o binding D1 as rotas respondem `503 { "error": "Banco de dados não
configurado (binding D1 ausente)" }`.

## Autenticação (JWT, de ponta a ponta)

Todas as rotas da API exigem login, exceto as públicas: `GET /api/health`,
`POST /api/auth/login` e `POST /api/auth/setup`. Sem token (ou com token
inválido/expirado) a API responde `401 { "error": "Não autenticado" }`.

| Rota | Quem pode | O quê |
| --- | --- | --- |
| `POST /api/auth/setup` | Pública, só com a tabela `users` vazia | Cria o primeiro administrador `{name, email, password}` (senha ≥ 8 caracteres). Depois que existe um usuário, responde 403. |
| `POST /api/auth/login` | Pública | `{email, password}` → `{token, user}` (token JWT HS256, 8h). E-mail ou senha errados respondem 401 genérico — ver lockout abaixo. |
| `GET /api/auth/me` | Logado | Devolve o usuário do token. |
| `POST /api/auth/logout` | Logado | Stateless — só confirma; o front apaga o token. |
| `GET /api/users` · `POST /api/users` · `PATCH /api/users/:id` | Só `admin` | Listar, criar corretor (`role: "agent"`) e alterar role/active. Outro papel responde 403. |

Senhas são guardadas como hash **PBKDF2** (WebCrypto, salt aleatório de 16
bytes, 100 mil iterações, SHA-256) na tabela `users` (migration
`0002_usuarios.sql`, colunas renomeadas na `0003`). Não há senha padrão no
código nem no repositório.

**Lockout de login:** 5 tentativas falhas seguidas bloqueiam a conta por
15 minutos (`failed_attempts` / `locked_until` na tabela `users`). Durante
o bloqueio, até a senha certa responde o mesmo 401 genérico — a resposta
nunca revela se o e-mail existe, se a conta está inativa ou bloqueada.
Quando o e-mail não existe, o servidor verifica a senha contra um hash
falso (dummy) para o tempo de resposta ser o mesmo (sem oráculo de tempo).

**Segredo JWT (`JWT_SECRET`):** o token é assinado com o secret do Worker
(`c.env.JWT_SECRET`). Sem ele, o login e as rotas protegidas respondem
500. Em produção ele já está definido como secret do Worker
`crm-imobiliario-api` (nunca commite o valor). Para trocar, no dashboard:
Worker > Settings > Variables > Add secret `JWT_SECRET` — ou
`wrangler secret put JWT_SECRET`. Localmente, copie
`apps/api/.dev.vars.example` para `apps/api/.dev.vars` (ignorado pelo git)
com um valor aleatório forte.

**No front:** o token fica em `localStorage` (chave `crm_token`) e vai em
`Authorization: Bearer` em toda chamada. Em 401 o front limpa a sessão e
volta para `/login`. O router exige login em todas as telas, exceto
`/login` e `/setup`. A sidebar mostra o nome do usuário logado e o botão
**Sair**; sem login, a sidebar fica escondida.

**Primeiro acesso em produção:** abra
https://crm-imobiliario-web.pages.dev/setup, crie a conta de
administrador e depois entre em `/login`. Usuários de demonstração não
existem — o banco remoto começa sem nenhum usuário.

## Segurança

Revisão feita em 2026-12-06 (migration 0003). Resumo das medidas:

- **Validação Zod em todos os endpoints:** schemas `.strict()` (campos
  desconhecidos são rejeitados com 400), strings com `trim()` e limite de
  tamanho, e-mail normalizado em minúsculas, enums fechados, números com
  teto. Filtros de query (`?status=`, `?source=`…) só aceitam valores do
  enum — qualquer outro valor responde 400. IDs de rota são limitados a
  64 caracteres.
- **SQL injection:** todas as consultas passam pelo Drizzle ORM
  (parametrizadas). Nenhum SQL é montado por interpolação de string com
  dado de usuário.
- **XSS:** o front nunca usa `v-html` com dado de usuário; todo texto de
  lead/imóvel/visita é renderizado como texto pelo Vue.
- **CORS restrito:** só a origem exata do front (`FRONT_URL`) e
  `http://localhost:5173` (dev) recebem `Access-Control-Allow-Origin`.
  Qualquer outra origem não recebe o cabeçalho e o navegador bloqueia a
  leitura da resposta. Nada de `*`.
- **Headers de segurança** em todas as respostas da API:
  `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`,
  `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
  `Referrer-Policy: no-referrer`, `Permissions-Policy` restrita e
  `Cache-Control: no-store`.
- **Senhas:** PBKDF2 (100 mil iterações, SHA-256, salt de 16 bytes),
  mínimo de 8 caracteres; senha e token nunca são logados.
- **Login:** lockout após 5 falhas (15 min), mensagem 401 genérica que não
  revela se o e-mail existe, verificação contra hash dummy quando o e-mail
  não existe (sem oráculo de tempo).
- **JWT:** segredo obrigatório (`JWT_SECRET`, sem fallback), expiração de
  8h, payload só com `sub`, `name`, `email` e `role` — nada sensível.
- **Sessão:** o token fica em `localStorage` com `Authorization: Bearer`.
  Foi uma escolha consciente: o front (Pages) e a API (Workers) são
  origens diferentes, então um cookie `httpOnly` precisaria de
  `SameSite=None; Secure` e ainda ficaria exposto a CSRF — o Bearer em
  `localStorage` evita CSRF, mas exige que o front nunca execute script
  de terceiros (por isso o CSP estrito e nenhum `v-html`).
- **Erros:** qualquer erro não tratado vira 500 genérico
  (`{ "error": "Erro interno do servidor" }`) — stack trace e detalhes do
  banco nunca vazam para o cliente.
- **Dependências:** `npm audit` não pôde rodar aqui (o registry interno
  bloqueia o endpoint de audit com 403 `policy_denied`); as dependências
  foram instaladas novas em 2026-12-06 (Hono 4.6, Drizzle 0.45, reka-ui
  2.12, vue-sonner 2.0). Rode `npm audit` num ambiente com acesso ao
  registry público antes de considerar este item fechado.

**Pendências conhecidas de segurança:** sem fluxo de "esqueci a senha",
sem 2FA, sem revogação de token (o logout é stateless — um token roubado
vale até expirar, no máximo 8h), sem rate limit por IP no login além do
lockout por conta (o lockout é durável no D1; o limite por IP seria por
isolate do Worker e não é confiável sozinho).

## Shell do front (shadcn-vue-admin)

O layout do front segue o
[shadcn-vue-admin](https://github.com/whbbit1999/shadcn-vue-admin)
(licença MIT, de Whbbit1999 — ver a atribuição no final deste README):
sidebar colapsável para ícones, header com breadcrumb e busca global
(⌘K / Ctrl+K), cabeçalho de página padronizado (título, descrição,
ações) e tabelas de dados com TanStack Table (busca, ordenação por
coluna, paginação).

O shell foi **adaptado**, não copiado: a arquitetura de layout do
template foi reimplementada neste projeto com os componentes oficiais do
registry shadcn-vue (`sidebar`, `command`, `breadcrumb`, `pagination`,
`collapsible`, `tooltip`, `kbd`, `popover`) e código próprio, mantendo
o router manual, os stores Pinia, a lib de API (Bearer JWT) e a
autenticação intactos — sem adotar o roteamento automático
(`vite-plugin-vue-layouts` / `unplugin-vue-router`), o TanStack Query
nem o i18n do template. O TanStack Table usado é a v8 (`@tanstack/vue-table@^8.21.3`),
compatível com o TypeScript/Vite atuais do projeto, em vez da v9 do
template. O tema continua o do projeto: claro por padrão (com
alternância para escuro no header), primário azul discreto e fonte
Inter.

## Cadastros em steps (sem modal)

Todos os cadastros do CRM (criar e editar) são páginas dedicadas com
wizard em steps — nada de modal para criar/editar (o `Dialog` só não
existe mais nesses fluxos; o `AlertDialog` continua só para confirmar
exclusões). O componente reutilizável é
`apps/web/src/components/forms/FormStepper.vue`: indicador de progresso,
navegação entre steps já visitados, validação por step com os mesmos
schemas Zod compartilhados com a API (`.pick()` por step + validação do
payload completo no submit), botões Voltar/Continuar e Salvar no último
step, toast de sucesso e retorno à lista após salvar. A edição carrega
os dados existentes e permite navegar entre os steps.

Rotas:

| Entidade | Criar | Editar |
| --- | --- | --- |
| Imóvel | `/properties/new` | `/properties/:id/edit` |
| Lead | `/leads/new` | `/leads/:id/edit` |
| Negociação | `/deals/new` | `/deals/:id/edit` |
| Visita | `/visits/new` | `/visits/:id/edit` |

Steps por entidade:

- **Imóvel** — 1 Básico (código, tipo, finalidade, status) · 2 Detalhes
  (preço, área, área do terreno, quartos, banheiros, vagas,
  financiamento, permuta) · 3 Localização (CEP, bairro, cidade, UF) ·
  4 Fotos e descrição (URLs de fotos, descrição, proprietário) ·
  5 Revisão. No step de localização, ao informar um CEP válido o
  endereço é preenchido automaticamente via
  [ViaCEP](https://viacep.com.br) (bairro, cidade e UF); se o CEP não
  existir ou o serviço falhar, aparece um aviso e o endereço é
  preenchido manualmente.
- **Lead** — 1 Dados (nome, telefone, e-mail) · 2 Interesse (origem,
  interesse, faixa de valor, imóvel de interesse, status, observações)
  · 3 Revisão.
- **Negociação** — 1 Lead e imóvel · 2 Etapa e valor (etapa, valor,
  observações) · 3 Revisão. Aceita `?leadId=...&propertyId=...` para
  pré-preencher.
- **Visita** — 1 Lead e imóvel · 2 Data e hora (data/hora, status,
  observações) · 3 Revisão. Aceita `?leadId=...&propertyId=...` para
  pré-preencher.

Gestão de usuários continua só pela API (`/api/users`, admin) — não há
tela de usuários no front (ver "O que ficou pendente").

> **Correção (6 Dec 2026):** o cadastro de imóvel não existia no front
> — a tela de Imóveis só listava e compartilhava no WhatsApp, sem
> botão "Novo imóvel", sem edição e sem exclusão (o store tinha
> `create/update/remove`, mas nada os chamava). A API sempre aceitou
> `POST /api/properties` (verificado: 201 com payload completo). Junto
> com a criação das páginas em steps, o schema compartilhado ganhou
> `financing` com padrão `false` (`packages/shared`), pois antes o campo
> era obrigatório sem default e um payload sem ele caía em 400.

## Páginas do front

1. **Dashboard** (`/`) — KPIs (leads ativos, visitas na semana, imóveis
   disponíveis, valor em negociação), resumo do funil e próximas visitas.
2. **Leads / Clientes** (`/leads`) — DataTable com busca global,
   ordenação, paginação e filtros por status/origem, criar e editar lead
   em páginas de steps (`/leads/new`, `/leads/:id/edit`), excluir com
   confirmação (AlertDialog), chamar no WhatsApp, toasts de sucesso/erro.
3. **Imóveis** (`/properties`) — DataTable com busca, ordenação por
   preço/código, paginação e filtros por finalidade/tipo/status, criar e
   editar imóvel em páginas de steps (`/properties/new`,
   `/properties/:id/edit`), excluir com confirmação (AlertDialog),
   compartilhar no WhatsApp por linha. A rota antiga `/imoveis`
   redireciona para cá.
4. **Funil** (`/deals`) — Kanban com 7 colunas (Novo lead, Primeiro contato,
   Visita agendada, Visita realizada, Proposta enviada, Em negociação,
   Fechado / Perdido). Mover por arrastar e soltar ou pelas setas, criar
   e editar negociação em páginas de steps (`/deals/new`,
   `/deals/:id/edit`). A rota antiga `/funil` redireciona para cá.
5. **Agenda** (`/visits`) — lista de visitas com data/hora, lead e imóvel
   vinculados, agendar e editar visita em páginas de steps (`/visits/new`,
   `/visits/:id/edit`), marcar como realizada ou cancelar. A rota antiga
   `/agenda` redireciona para cá.

O visual segue o design system oficial do shadcn: fundo branco, neutros
zinc, acento azul discreto (`--primary` azul), fonte Inter, sem gradientes
e sem cores gritantes. Estados de loading usam Skeleton, erros usam Alert
com botão de retry, e ações mostram toast (Sonner).

## O que ficou pendente

1. **Integrações** — Google Agenda nas visitas, captura de leads de
   e-mail/WhatsApp. (ViaCEP no cadastro de imóveis já está feito — ver
   "Cadastros em steps".)
2. **Comissões e relatórios** — valores fechados por mês e relatório de funil.
3. **Gestão de usuários no front** — hoje criar/desativar usuários é só pela
   API (`/api/users`, admin); falta uma tela de usuários no Vue.
4. **Recuperação de senha e 2FA** — ainda não existem (ver "Segurança").
5. **`npm audit`** — não pôde rodar no ambiente atual (registry interno
   bloqueia); rodar num ambiente com acesso ao registry público.

Já feito e em produção: D1 remoto `crm-imobiliario`, Worker
`crm-imobiliario-api`, Pages `crm-imobiliario-web`, deploy automático por
push na `main` (Workers Builds + Pages), autenticação JWT (ver acima),
componentes shadcn-vue oficiais, tabelas/colunas em inglês (migration
0003), revisão de segurança (ver "Segurança"), o shell
shadcn-vue-admin (ver acima) e os cadastros em steps com autofill de
endereço via ViaCEP (ver acima).

## Créditos

- **shadcn-vue-admin** — layout do front adaptado a partir do projeto de
  [Whbbit1999](https://github.com/whbbit1999/shadcn-vue-admin),
  licenciado sob **MIT License** (Copyright © Whbbit1999). O shell foi
  reimplementado neste repositório com componentes oficiais do registry
  shadcn-vue e código próprio; nenhum arquivo do template foi copiado
  verbatim.
- **shadcn-vue** — componentes de UI (registry oficial, licença MIT).
