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
Vite para `http://localhost:3001` em dev) — os stores Pinia não usam mais
seed local: criar, editar, excluir, mover no funil e agendar visita chamam
a API e só então atualizam a tela. Se a API estiver fora do ar, as telas
mostram o erro e um botão "Tentar novamente" em vez de mostrar dados
falsos.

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

1. **Criar o D1 remoto** com a conta Cloudflare do Jorge (ver o passo a passo
   acima), preencher o `database_id` no `wrangler.toml` e rodar migrate +
   seed + deploy.
2. **Autenticação** — login do corretor (sessão/JWT) e proteção das rotas.
3. **Front em produção** — publicar o Vue (ex.: Cloudflare Pages) e ajustar o
   `FRONT_URL` da API.
4. **Integrações** — ViaCEP no cadastro de imóveis, Google Agenda nas visitas,
   captura de leads de e-mail/WhatsApp.
5. **Comissões e relatórios** — valores fechados por mês e relatório de funil.
