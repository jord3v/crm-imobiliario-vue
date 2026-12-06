-- Migration inicial do CRM Imobiliário (Cloudflare D1 / SQLite).
-- Gerada a partir de apps/api/src/db/schema.ts (Drizzle ORM).
-- Aplicar local:  npx wrangler d1 migrations apply crm-imobiliario --local
-- Aplicar remoto: npx wrangler d1 migrations apply crm-imobiliario --remote

CREATE TABLE IF NOT EXISTS `leads` (
  `id` text PRIMARY KEY NOT NULL,
  `nome` text NOT NULL,
  `telefone` text NOT NULL,
  `email` text,
  `origem` text NOT NULL,
  `interesse` text NOT NULL,
  `faixa_valor_min` real,
  `faixa_valor_max` real,
  `status` text NOT NULL,
  `imovel_interesse_id` text,
  `observacoes` text,
  `criado_em` text NOT NULL
);
CREATE INDEX IF NOT EXISTS `leads_status_idx` ON `leads` (`status`);

CREATE TABLE IF NOT EXISTS `imoveis` (
  `id` text PRIMARY KEY NOT NULL,
  `codigo` text NOT NULL,
  `tipo` text NOT NULL,
  `finalidade` text NOT NULL,
  `valor` real NOT NULL,
  `dormitorios` integer NOT NULL DEFAULT 0,
  `banheiros` integer NOT NULL DEFAULT 0,
  `vagas` integer NOT NULL DEFAULT 0,
  `metragem` real NOT NULL,
  `area_terreno` real,
  `bairro` text NOT NULL,
  `cidade` text NOT NULL,
  `uf` text NOT NULL,
  `cep` text,
  `financiamento` integer NOT NULL DEFAULT 0,
  `permuta` integer NOT NULL DEFAULT 0,
  `status` text NOT NULL,
  `descricao` text,
  `fotos` text NOT NULL DEFAULT '[]',
  `proprietario_id` text,
  `criado_em` text NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS `imoveis_codigo_idx` ON `imoveis` (`codigo`);
CREATE INDEX IF NOT EXISTS `imoveis_status_idx` ON `imoveis` (`status`);

CREATE TABLE IF NOT EXISTS `negociacoes` (
  `id` text PRIMARY KEY NOT NULL,
  `lead_id` text NOT NULL,
  `imovel_id` text NOT NULL,
  `etapa` text NOT NULL,
  `valor` real NOT NULL,
  `observacoes` text,
  `criado_em` text NOT NULL,
  `atualizado_em` text NOT NULL
);
CREATE INDEX IF NOT EXISTS `negociacoes_lead_idx` ON `negociacoes` (`lead_id`);
CREATE INDEX IF NOT EXISTS `negociacoes_imovel_idx` ON `negociacoes` (`imovel_id`);

CREATE TABLE IF NOT EXISTS `visitas` (
  `id` text PRIMARY KEY NOT NULL,
  `lead_id` text NOT NULL,
  `imovel_id` text NOT NULL,
  `data_hora` text NOT NULL,
  `status` text NOT NULL,
  `observacoes` text,
  `criado_em` text NOT NULL
);
CREATE INDEX IF NOT EXISTS `visitas_lead_idx` ON `visitas` (`lead_id`);
CREATE INDEX IF NOT EXISTS `visitas_imovel_idx` ON `visitas` (`imovel_id`);
