-- =====================================
-- V06 — Temas sazonais (Natal e Ano Novo)
-- =====================================
-- Liga/desliga, pelas Configurações do painel, os efeitos de fim de ano
-- nas telas de ingresso, acompanhamento da fila e painel do barbeiro:
--   - Natal:    neve + gorro natalino  (18/12 00h até 25/12 23h)
--   - Ano Novo: fogos + champanhe      (26/12 00h até 01/01 23h)
--
-- O calendário fica no código (`src/lib/seasonalTheme.ts`); o banco só
-- guarda se cada tema está ligado. Os dois começam ligados.
ALTER TABLE public.shop_settings
  ADD COLUMN IF NOT EXISTS christmas_theme_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS new_year_theme_enabled boolean NOT NULL DEFAULT true;
