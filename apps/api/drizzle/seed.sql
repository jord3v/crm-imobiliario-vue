-- Seed de DEMONSTRAÇÃO do CRM Imobiliário (mesmos dados de
-- packages/shared/src/index.ts — nomes fictícios, NÃO são dados reais).
-- INSERT OR IGNORE: pode rodar mais de uma vez sem duplicar.
-- Local:  npm run db:seed:local    (dentro de apps/api)
-- Remoto: npm run db:seed:remote   (depois de criar o D1 remoto)

INSERT OR IGNORE INTO leads (id, nome, telefone, email, origem, interesse, faixa_valor_min, faixa_valor_max, status, imovel_interesse_id, observacoes, criado_em) VALUES
('lead-01', 'Mariana Souza', '(11) 98765-1010', 'mariana.souza@exemplo.com', 'WhatsApp', 'compra', 350000, 550000, 'visita', 'imov-01', 'Procura apê com 2 quartos perto do metrô.', '2026-12-01T10:00:00-03:00'),
('lead-02', 'Carlos Almeida', '(11) 97654-2020', 'carlos.almeida@exemplo.com', 'Instagram', 'aluguel', 2500, 4000, 'em_atendimento', 'imov-03', 'Precisa de vaga de garagem.', '2026-12-02T14:30:00-03:00'),
('lead-03', 'Fernanda Lima', '(21) 96543-3030', NULL, 'Indicação', 'compra', 600000, 900000, 'proposta', 'imov-02', 'Indicada pela cliente Patrícia Ramos.', '2026-11-28T09:15:00-03:00'),
('lead-04', 'Rafael Torres', '(11) 95432-4040', 'rafael.torres@exemplo.com', 'Portal', 'compra', 250000, 380000, 'novo', 'imov-04', 'Primeiro imóvel, aceita financiamento.', '2026-12-05T18:00:00-03:00'),
('lead-05', 'Juliana Castro', '(31) 94321-5050', 'juliana.castro@exemplo.com', 'Site', 'aluguel', 1800, 2800, 'em_atendimento', 'imov-05', 'Mudança prevista para janeiro.', '2026-12-04T11:45:00-03:00'),
('lead-06', 'Pedro Henrique Mendes', '(11) 93210-6060', NULL, 'WhatsApp', 'compra', 1200000, 1800000, 'proposta', 'imov-06', 'Casa com quintal, bairro tranquilo.', '2026-11-25T16:20:00-03:00');

INSERT OR IGNORE INTO imoveis (id, codigo, tipo, finalidade, valor, dormitorios, banheiros, vagas, metragem, area_terreno, bairro, cidade, uf, cep, financiamento, permuta, status, descricao, fotos, proprietario_id, criado_em) VALUES
('imov-01', 'AP01', 'apartamento', 'venda', 480000, 2, 1, 1, 68, NULL, 'Jardim São José', 'São Paulo', 'SP', '05875-000', 1, 0, 'disponivel', 'Apartamento com varanda e área de lazer no condomínio.', '[]', NULL, '2026-11-20T10:00:00-03:00'),
('imov-02', 'AP02', 'apartamento', 'venda', 750000, 3, 2, 2, 110, NULL, 'Moema', 'São Paulo', 'SP', '04077-000', 1, 0, 'disponivel', 'Apartamento amplo, 3 quartos sendo 1 suíte, andar alto.', '[]', NULL, '2026-11-18T10:00:00-03:00'),
('imov-03', 'CS01', 'casa', 'locacao', 3200, 3, 2, 2, 140, 250, 'Capão Redondo', 'São Paulo', 'SP', '05860-000', 0, 0, 'disponivel', 'Casa com quintal e churrasqueira, ideal para família.', '[]', NULL, '2026-11-22T10:00:00-03:00'),
('imov-04', 'AP03', 'apartamento', 'venda', 320000, 2, 1, 1, 55, NULL, 'Santo Amaro', 'São Paulo', 'SP', '04700-000', 1, 0, 'disponivel', 'Apartamento compacto, ótimo para primeiro imóvel.', '[]', NULL, '2026-12-01T10:00:00-03:00'),
('imov-05', 'AP04', 'apartamento', 'locacao', 2400, 1, 1, 0, 42, NULL, 'Bela Vista', 'São Paulo', 'SP', '01310-000', 0, 0, 'disponivel', 'Studio mobiliado, próximo ao metrô.', '[]', NULL, '2026-12-02T10:00:00-03:00'),
('imov-06', 'CS02', 'casa', 'venda', 1450000, 4, 3, 3, 220, 400, 'Morumbi', 'São Paulo', 'SP', '05700-000', 1, 0, 'reservado', 'Casa em condomínio fechado, 4 quartos, piscina.', '[]', NULL, '2026-11-15T10:00:00-03:00');

INSERT OR IGNORE INTO negociacoes (id, lead_id, imovel_id, etapa, valor, observacoes, criado_em, atualizado_em) VALUES
('neg-01', 'lead-01', 'imov-01', 'visita_realizada', 480000, 'Visita feita, gostou do imóvel.', '2026-12-02T10:00:00-03:00', '2026-12-04T10:00:00-03:00'),
('neg-02', 'lead-03', 'imov-02', 'proposta', 720000, 'Proposta enviada, aguardando retorno.', '2026-11-29T10:00:00-03:00', '2026-12-03T10:00:00-03:00'),
('neg-03', 'lead-06', 'imov-06', 'negociacao', 1400000, 'Negociando forma de pagamento.', '2026-11-26T10:00:00-03:00', '2026-12-05T10:00:00-03:00'),
('neg-04', 'lead-02', 'imov-03', 'contato', 3200, 'Primeiro contato feito por WhatsApp.', '2026-12-03T10:00:00-03:00', '2026-12-03T10:00:00-03:00'),
('neg-05', 'lead-04', 'imov-04', 'novo', 320000, '', '2026-12-05T18:00:00-03:00', '2026-12-05T18:00:00-03:00');

INSERT OR IGNORE INTO visitas (id, lead_id, imovel_id, data_hora, status, observacoes, criado_em) VALUES
('vis-01', 'lead-01', 'imov-01', '2026-12-07T10:00:00-03:00', 'agendada', 'Levar chave do apartamento.', '2026-12-04T10:00:00-03:00'),
('vis-02', 'lead-02', 'imov-03', '2026-12-08T15:00:00-03:00', 'agendada', '', '2026-12-04T11:00:00-03:00'),
('vis-03', 'lead-03', 'imov-02', '2026-12-03T11:00:00-03:00', 'realizada', 'Cliente gostou, pediu proposta.', '2026-12-01T10:00:00-03:00'),
('vis-04', 'lead-05', 'imov-05', '2026-12-09T09:30:00-03:00', 'agendada', 'Studio mobiliado.', '2026-12-05T10:00:00-03:00');
