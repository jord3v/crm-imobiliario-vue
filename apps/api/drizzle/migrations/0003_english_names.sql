-- Migration 0003 — English table/column names + login lockout columns.
-- Renames only (ALTER TABLE ... RENAME TO / RENAME COLUMN) and value
-- mappings for stored enum values — NO data is dropped or recreated.
-- The demo seed (6 leads, 6 properties, 5 deals, 4 visits) survives, and
-- any existing user (e.g. the admin created via /setup) is preserved.
-- Apply local:  npx wrangler d1 migrations apply crm-imobiliario --local
-- Apply remote: via the Cloudflare D1 API (see scripts/d1-remote.mjs).

-- ---------------------------------------------------------------------------
-- users (was `usuarios`)
-- ---------------------------------------------------------------------------
ALTER TABLE `usuarios` RENAME TO `users`;
ALTER TABLE `users` RENAME COLUMN `nome` TO `name`;
ALTER TABLE `users` RENAME COLUMN `senha_hash` TO `password_hash`;
ALTER TABLE `users` RENAME COLUMN `papel` TO `role`;
ALTER TABLE `users` RENAME COLUMN `ativo` TO `active`;
ALTER TABLE `users` RENAME COLUMN `criado_em` TO `created_at`;
ALTER TABLE `users` RENAME COLUMN `atualizado_em` TO `updated_at`;
ALTER TABLE `users` ADD COLUMN `failed_attempts` integer NOT NULL DEFAULT 0;
ALTER TABLE `users` ADD COLUMN `locked_until` text;
UPDATE `users` SET `role` = 'agent' WHERE `role` = 'corretor';
DROP INDEX IF EXISTS `usuarios_email_idx`;
CREATE UNIQUE INDEX IF NOT EXISTS `users_email_idx` ON `users` (`email`);

-- ---------------------------------------------------------------------------
-- leads (same table name; columns + stored enum values -> English)
-- ---------------------------------------------------------------------------
ALTER TABLE `leads` RENAME COLUMN `nome` TO `name`;
ALTER TABLE `leads` RENAME COLUMN `telefone` TO `phone`;
ALTER TABLE `leads` RENAME COLUMN `origem` TO `source`;
ALTER TABLE `leads` RENAME COLUMN `interesse` TO `interest`;
ALTER TABLE `leads` RENAME COLUMN `faixa_valor_min` TO `min_price`;
ALTER TABLE `leads` RENAME COLUMN `faixa_valor_max` TO `max_price`;
ALTER TABLE `leads` RENAME COLUMN `imovel_interesse_id` TO `property_id`;
ALTER TABLE `leads` RENAME COLUMN `observacoes` TO `notes`;
ALTER TABLE `leads` RENAME COLUMN `criado_em` TO `created_at`;
ALTER TABLE `leads` ADD COLUMN `updated_at` text NOT NULL DEFAULT '';
UPDATE `leads` SET `updated_at` = `created_at` WHERE `updated_at` = '';
UPDATE `leads` SET `interest` = 'buy' WHERE `interest` = 'compra';
UPDATE `leads` SET `interest` = 'rent' WHERE `interest` = 'aluguel';
UPDATE `leads` SET `status` = 'new' WHERE `status` = 'novo';
UPDATE `leads` SET `status` = 'in_progress' WHERE `status` = 'em_atendimento';
UPDATE `leads` SET `status` = 'visit' WHERE `status` = 'visita';
UPDATE `leads` SET `status` = 'proposal' WHERE `status` = 'proposta';
UPDATE `leads` SET `status` = 'closed' WHERE `status` = 'fechado';
UPDATE `leads` SET `status` = 'lost' WHERE `status` = 'perdido';

-- ---------------------------------------------------------------------------
-- properties (was `imoveis`)
-- ---------------------------------------------------------------------------
ALTER TABLE `imoveis` RENAME TO `properties`;
ALTER TABLE `properties` RENAME COLUMN `codigo` TO `code`;
ALTER TABLE `properties` RENAME COLUMN `tipo` TO `type`;
ALTER TABLE `properties` RENAME COLUMN `finalidade` TO `purpose`;
ALTER TABLE `properties` RENAME COLUMN `valor` TO `price`;
ALTER TABLE `properties` RENAME COLUMN `dormitorios` TO `bedrooms`;
ALTER TABLE `properties` RENAME COLUMN `banheiros` TO `bathrooms`;
ALTER TABLE `properties` RENAME COLUMN `vagas` TO `parking_spaces`;
ALTER TABLE `properties` RENAME COLUMN `metragem` TO `area`;
ALTER TABLE `properties` RENAME COLUMN `area_terreno` TO `land_area`;
ALTER TABLE `properties` RENAME COLUMN `bairro` TO `neighborhood`;
ALTER TABLE `properties` RENAME COLUMN `cidade` TO `city`;
ALTER TABLE `properties` RENAME COLUMN `uf` TO `state`;
ALTER TABLE `properties` RENAME COLUMN `cep` TO `zip_code`;
ALTER TABLE `properties` RENAME COLUMN `financiamento` TO `financing`;
ALTER TABLE `properties` RENAME COLUMN `permuta` TO `exchange`;
ALTER TABLE `properties` RENAME COLUMN `descricao` TO `description`;
ALTER TABLE `properties` RENAME COLUMN `fotos` TO `photos`;
ALTER TABLE `properties` RENAME COLUMN `proprietario_id` TO `owner_id`;
ALTER TABLE `properties` RENAME COLUMN `criado_em` TO `created_at`;
ALTER TABLE `properties` ADD COLUMN `updated_at` text NOT NULL DEFAULT '';
UPDATE `properties` SET `updated_at` = `created_at` WHERE `updated_at` = '';
UPDATE `properties` SET `type` = 'apartment' WHERE `type` = 'apartamento';
UPDATE `properties` SET `type` = 'house' WHERE `type` = 'casa';
UPDATE `properties` SET `type` = 'commercial' WHERE `type` = 'comercial';
UPDATE `properties` SET `type` = 'land' WHERE `type` = 'terreno';
UPDATE `properties` SET `purpose` = 'sale' WHERE `purpose` = 'venda';
UPDATE `properties` SET `purpose` = 'rent' WHERE `purpose` = 'locacao';
UPDATE `properties` SET `purpose` = 'seasonal' WHERE `purpose` = 'temporada';
UPDATE `properties` SET `status` = 'available' WHERE `status` = 'disponivel';
UPDATE `properties` SET `status` = 'reserved' WHERE `status` = 'reservado';
UPDATE `properties` SET `status` = 'sold' WHERE `status` = 'vendido';
UPDATE `properties` SET `status` = 'rented' WHERE `status` = 'alugado';
DROP INDEX IF EXISTS `imoveis_codigo_idx`;
DROP INDEX IF EXISTS `imoveis_status_idx`;
CREATE UNIQUE INDEX IF NOT EXISTS `properties_code_idx` ON `properties` (`code`);
CREATE INDEX IF NOT EXISTS `properties_status_idx` ON `properties` (`status`);

-- ---------------------------------------------------------------------------
-- deals (was `negociacoes`)
-- ---------------------------------------------------------------------------
ALTER TABLE `negociacoes` RENAME TO `deals`;
ALTER TABLE `deals` RENAME COLUMN `imovel_id` TO `property_id`;
ALTER TABLE `deals` RENAME COLUMN `etapa` TO `stage`;
ALTER TABLE `deals` RENAME COLUMN `valor` TO `value`;
ALTER TABLE `deals` RENAME COLUMN `observacoes` TO `notes`;
ALTER TABLE `deals` RENAME COLUMN `criado_em` TO `created_at`;
ALTER TABLE `deals` RENAME COLUMN `atualizado_em` TO `updated_at`;
UPDATE `deals` SET `stage` = 'new' WHERE `stage` = 'novo';
UPDATE `deals` SET `stage` = 'contact' WHERE `stage` = 'contato';
UPDATE `deals` SET `stage` = 'visit_scheduled' WHERE `stage` = 'visita_agendada';
UPDATE `deals` SET `stage` = 'visit_done' WHERE `stage` = 'visita_realizada';
UPDATE `deals` SET `stage` = 'proposal' WHERE `stage` = 'proposta';
UPDATE `deals` SET `stage` = 'negotiating' WHERE `stage` = 'negociacao';
UPDATE `deals` SET `stage` = 'closed' WHERE `stage` = 'fechado';
UPDATE `deals` SET `stage` = 'lost' WHERE `stage` = 'perdido';
DROP INDEX IF EXISTS `negociacoes_lead_idx`;
DROP INDEX IF EXISTS `negociacoes_imovel_idx`;
CREATE INDEX IF NOT EXISTS `deals_lead_idx` ON `deals` (`lead_id`);
CREATE INDEX IF NOT EXISTS `deals_property_idx` ON `deals` (`property_id`);

-- ---------------------------------------------------------------------------
-- visits (was `visitas`)
-- ---------------------------------------------------------------------------
ALTER TABLE `visitas` RENAME TO `visits`;
ALTER TABLE `visits` RENAME COLUMN `imovel_id` TO `property_id`;
ALTER TABLE `visits` RENAME COLUMN `data_hora` TO `scheduled_at`;
ALTER TABLE `visits` RENAME COLUMN `observacoes` TO `notes`;
ALTER TABLE `visits` RENAME COLUMN `criado_em` TO `created_at`;
UPDATE `visits` SET `status` = 'scheduled' WHERE `status` = 'agendada';
UPDATE `visits` SET `status` = 'done' WHERE `status` = 'realizada';
UPDATE `visits` SET `status` = 'cancelled' WHERE `status` = 'cancelada';
DROP INDEX IF EXISTS `visitas_lead_idx`;
DROP INDEX IF EXISTS `visitas_imovel_idx`;
CREATE INDEX IF NOT EXISTS `visits_lead_idx` ON `visits` (`lead_id`);
CREATE INDEX IF NOT EXISTS `visits_property_idx` ON `visits` (`property_id`);
