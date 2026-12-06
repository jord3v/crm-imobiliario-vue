-- Demo seed for the CRM (same data as packages/shared/src/index.ts —
-- fictitious names, NOT real data).
-- INSERT OR IGNORE: safe to run more than once.
-- Local:  npm run db:seed:local    (inside apps/api)
-- Remote: npm run db:seed:remote   (after creating the remote D1)

INSERT OR IGNORE INTO leads (id, name, phone, email, source, interest, min_price, max_price, status, property_id, notes, created_at, updated_at) VALUES
('lead-01', 'Mariana Souza', '(11) 98765-1010', 'mariana.souza@exemplo.com', 'WhatsApp', 'buy', 350000, 550000, 'visit', 'imov-01', 'Procura apê com 2 quartos perto do metrô.', '2026-12-01T10:00:00-03:00', '2026-12-01T10:00:00-03:00'),
('lead-02', 'Carlos Almeida', '(11) 97654-2020', 'carlos.almeida@exemplo.com', 'Instagram', 'rent', 2500, 4000, 'in_progress', 'imov-03', 'Precisa de vaga de garagem.', '2026-12-02T14:30:00-03:00', '2026-12-02T14:30:00-03:00'),
('lead-03', 'Fernanda Lima', '(21) 96543-3030', NULL, 'Indicação', 'buy', 600000, 900000, 'proposal', 'imov-02', 'Indicada pela cliente Patrícia Ramos.', '2026-11-28T09:15:00-03:00', '2026-11-28T09:15:00-03:00'),
('lead-04', 'Rafael Torres', '(11) 95432-4040', 'rafael.torres@exemplo.com', 'Portal', 'buy', 250000, 380000, 'new', 'imov-04', 'Primeiro imóvel, aceita financiamento.', '2026-12-05T18:00:00-03:00', '2026-12-05T18:00:00-03:00'),
('lead-05', 'Juliana Castro', '(31) 94321-5050', 'juliana.castro@exemplo.com', 'Site', 'rent', 1800, 2800, 'in_progress', 'imov-05', 'Mudança prevista para janeiro.', '2026-12-04T11:45:00-03:00', '2026-12-04T11:45:00-03:00'),
('lead-06', 'Pedro Henrique Mendes', '(11) 93210-6060', NULL, 'WhatsApp', 'buy', 1200000, 1800000, 'proposal', 'imov-06', 'Casa com quintal, bairro tranquilo.', '2026-11-25T16:20:00-03:00', '2026-11-25T16:20:00-03:00');

INSERT OR IGNORE INTO properties (id, code, type, purpose, price, bedrooms, bathrooms, parking_spaces, area, land_area, neighborhood, city, state, zip_code, financing, exchange, status, description, photos, owner_id, created_at, updated_at) VALUES
('imov-01', 'AP01', 'apartment', 'sale', 480000, 2, 1, 1, 68, NULL, 'Jardim São José', 'São Paulo', 'SP', '05875-000', 1, 0, 'available', 'Apartamento com varanda e área de lazer no condomínio.', '[]', NULL, '2026-11-20T10:00:00-03:00', '2026-11-20T10:00:00-03:00'),
('imov-02', 'AP02', 'apartment', 'sale', 750000, 3, 2, 2, 110, NULL, 'Moema', 'São Paulo', 'SP', '04077-000', 1, 0, 'available', 'Apartamento amplo, 3 quartos sendo 1 suíte, andar alto.', '[]', NULL, '2026-11-18T10:00:00-03:00', '2026-11-18T10:00:00-03:00'),
('imov-03', 'CS01', 'house', 'rent', 3200, 3, 2, 2, 140, 250, 'Capão Redondo', 'São Paulo', 'SP', '05860-000', 0, 0, 'available', 'Casa com quintal e churrasqueira, ideal para família.', '[]', NULL, '2026-11-22T10:00:00-03:00', '2026-11-22T10:00:00-03:00'),
('imov-04', 'AP03', 'apartment', 'sale', 320000, 2, 1, 1, 55, NULL, 'Santo Amaro', 'São Paulo', 'SP', '04700-000', 1, 0, 'available', 'Apartamento compacto, ótimo para primeiro imóvel.', '[]', NULL, '2026-12-01T10:00:00-03:00', '2026-12-01T10:00:00-03:00'),
('imov-05', 'AP04', 'apartment', 'rent', 2400, 1, 1, 0, 42, NULL, 'Bela Vista', 'São Paulo', 'SP', '01310-000', 0, 0, 'available', 'Studio mobiliado, próximo ao metrô.', '[]', NULL, '2026-12-02T10:00:00-03:00', '2026-12-02T10:00:00-03:00'),
('imov-06', 'CS02', 'house', 'sale', 1450000, 4, 3, 3, 220, 400, 'Morumbi', 'São Paulo', 'SP', '05700-000', 1, 0, 'reserved', 'Casa em condomínio fechado, 4 quartos, piscina.', '[]', NULL, '2026-11-15T10:00:00-03:00', '2026-11-15T10:00:00-03:00');

INSERT OR IGNORE INTO deals (id, lead_id, property_id, stage, value, notes, created_at, updated_at) VALUES
('neg-01', 'lead-01', 'imov-01', 'visit_done', 480000, 'Visita feita, gostou do imóvel.', '2026-12-02T10:00:00-03:00', '2026-12-04T10:00:00-03:00'),
('neg-02', 'lead-03', 'imov-02', 'proposal', 720000, 'Proposta enviada, aguardando retorno.', '2026-11-29T10:00:00-03:00', '2026-12-03T10:00:00-03:00'),
('neg-03', 'lead-06', 'imov-06', 'negotiating', 1400000, 'Negociando forma de pagamento.', '2026-11-26T10:00:00-03:00', '2026-12-05T10:00:00-03:00'),
('neg-04', 'lead-02', 'imov-03', 'contact', 3200, 'Primeiro contato feito por WhatsApp.', '2026-12-03T10:00:00-03:00', '2026-12-03T10:00:00-03:00'),
('neg-05', 'lead-04', 'imov-04', 'new', 320000, '', '2026-12-05T18:00:00-03:00', '2026-12-05T18:00:00-03:00');

INSERT OR IGNORE INTO visits (id, lead_id, property_id, scheduled_at, status, notes, created_at) VALUES
('vis-01', 'lead-01', 'imov-01', '2026-12-07T10:00:00-03:00', 'scheduled', 'Levar chave do apartamento.', '2026-12-04T10:00:00-03:00'),
('vis-02', 'lead-02', 'imov-03', '2026-12-08T15:00:00-03:00', 'scheduled', '', '2026-12-04T11:00:00-03:00'),
('vis-03', 'lead-03', 'imov-02', '2026-12-03T11:00:00-03:00', 'done', 'Cliente gostou, pediu proposta.', '2026-12-01T10:00:00-03:00'),
('vis-04', 'lead-05', 'imov-05', '2026-12-09T09:30:00-03:00', 'scheduled', 'Studio mobiliado.', '2026-12-05T10:00:00-03:00');
