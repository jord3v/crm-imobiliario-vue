-- Migration 0002 — tabela de usuários (autenticação JWT).
-- Aplicar local:  npx wrangler d1 migrations apply crm-imobiliario --local
-- Aplicar remoto: npx wrangler d1 migrations apply crm-imobiliario --remote

CREATE TABLE IF NOT EXISTS `usuarios` (
  `id` text PRIMARY KEY NOT NULL,
  `nome` text NOT NULL,
  `email` text NOT NULL,
  `senha_hash` text NOT NULL,
  `papel` text NOT NULL,
  `ativo` integer NOT NULL DEFAULT 1,
  `criado_em` text NOT NULL,
  `atualizado_em` text NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS `usuarios_email_idx` ON `usuarios` (`email`);
