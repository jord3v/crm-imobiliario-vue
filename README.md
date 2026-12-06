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
| Front (`apps/web`) | Vue 3 + TypeScript + Vite, Vue Router, Pinia, Tailwind CSS v4, shadcn-vue (componentes em `src/components/ui`), lucide-vue-next |
| API (`apps/api`) | Hono.js + TypeScript rodando no Cloudflare Workers, validação com Zod, CORS |
| Banco (`apps/api`) | Cloudflare D1 (SQLite) + Drizzle ORM — local via `wrangler dev --local`, remoto no Workers |
| Compartilhado (`packages/shared`) | Tipos e schemas Zod de `Lead`, `Cliente`, `Imovel`, `Negociacao` e `Visita`, usados pelo front e pelo back |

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
│   └── src/
│       ├── components/ui/  # Button, Input, Card, Badge, Dialog, Select, Table, Label, Textarea
│       ├── components/ApiAlert.vue  # loading/erro da API com retry
│       ├── lib/api.ts      # cliente fetch da API Hono
│       ├── views/          # Dashboard, Leads, Imóveis, Funil, Agenda
│       ├── stores/         # Pinia (leads, imóveis, negociações, visitas) — via API
│       └── router/         # Vue Router
└── apps/api/               # API Hono (Cloudflare Workers + D1)
    ├── wrangler.toml       # Worker + binding D1 (database_id com placeholder)
    ├── drizzle.config.ts   # config do drizzle-kit
    ├── drizzle/
    │   ├── migrations/0001_init.sql  # tabelas leads, imoveis, negociacoes, visitas
    │   └── seed.sql        # dados de demonstração (mesmos do shared)
    └── src/
        ├── index.ts        # entrada do Worker (export default app)
        ├── app.ts          # rotas REST /api/*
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
- **Valores:** o `shared` define valores em **reais** como número (ex.:
  `480000`), não em centavos — o D1 guarda `valor` como REAL. Datas são
  texto ISO 8601 e booleanos são INTEGER 0/1 (o SQLite não tem booleano).

### Colocar o banco no ar (remoto) — falta fazer, precisa da conta Cloudflare do Jorge

```bash
npx wrangler login
npx wrangler d1 create crm-imobiliario
# copiar o `database_id` devolvido e colar em apps/api/wrangler.toml
# (no lugar de 00000000-0000-0000-0000-000000000000)
npm run db:migrate:remote --workspace=@crm/api
npm run db:seed:remote --workspace=@crm/api
npm run deploy --workspace=@crm/api
```

Depois do deploy, ajustar `FRONT_URL` no `wrangler.toml` para a URL do front
em produção.

## Deploy na Cloudflare (automático)

O deploy automático escolhido é via **GitHub Actions**: cada push na branch
`main` dispara o deploy só do que mudou — a API quando muda `apps/api/**`
ou `packages/shared/**`, o front quando muda `apps/web/**` ou
`packages/shared/**`. Os workflows estão em `.github/workflows/`
(`deploy-api.yml` e `deploy-web.yml`).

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
| `GET /api/health` | Saúde da API (inclui `db: "d1"` ou `"ausente"`) |
| `GET/POST /api/leads` · `GET/PATCH/DELETE /api/leads/:id` | Leads |
| `GET/POST /api/imoveis` · `GET/PATCH/DELETE /api/imoveis/:id` | Imóveis |
| `GET/POST/PATCH /api/negociacoes` | Negociações (funil) |
| `GET/POST/PATCH /api/visitas` | Visitas |

Sem o binding D1 as rotas respondem `503 { "erro": "Banco de dados não
configurado (binding D1 ausente)" }`.

## Páginas do front

1. **Dashboard** — KPIs (leads ativos, visitas na semana, imóveis disponíveis,
   valor em negociação), resumo do funil e próximas visitas.
2. **Leads / Clientes** — tabela com busca e filtro por status/origem, criar e
   editar lead em Dialog, excluir, chamar no WhatsApp.
3. **Imóveis** — grade de cards com foto placeholder, código, valor em R$,
   filtros por finalidade/tipo/status e compartilhar no WhatsApp.
4. **Funil** — Kanban com 7 colunas (Novo lead, Primeiro contato, Visita
   agendada, Visita realizada, Proposta enviada, Em negociação,
   Fechado / Perdido). Mover por arrastar e soltar ou pelas setas.
5. **Agenda** — lista de visitas com data/hora, lead e imóvel vinculados,
   agendar visita, marcar como realizada ou cancelar.

## O que ficou pendente

1. **Criar o D1 remoto** com a conta Cloudflare do Jorge (ver "Deploy na
   Cloudflare"), preencher o `database_id` no `wrangler.toml`, criar o
   token e os secrets/vars no GitHub e rodar migrate + seed remoto.
   O deploy automático (GitHub Actions) já está pronto — falta só ligar.
2. **Autenticação** — login do corretor (sessão/JWT) e proteção das rotas.
3. **Front em produção** — publicar o Vue no Pages `crm-imobiliario-web`
   (automático, ver "Deploy na Cloudflare") e ajustar o `FRONT_URL` da
   API para a URL do Pages.
4. **Integrações** — ViaCEP no cadastro de imóveis, Google Agenda nas visitas,
   captura de leads de e-mail/WhatsApp.
5. **Comissões e relatórios** — valores fechados por mês e relatório de funil.
