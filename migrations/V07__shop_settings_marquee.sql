-- =====================================
-- V07 — Letreiro de avisos no topo do site
-- =====================================
-- Faixa com texto rolando, fixa no topo das telas do cliente (entrada da
-- fila, acompanhamento e atendimento). O barbeiro liga/desliga, escreve o
-- texto e escolhe a cor em Configurações.
--
-- As cores (classes de estilo) ficam em `src/lib/marquee.ts`; o banco só
-- guarda qual foi escolhida. Começa desligado.
--
-- Rodar ANTES de publicar o site: ele passa a ler estas colunas.
ALTER TABLE public.shop_settings
  ADD COLUMN IF NOT EXISTS marquee_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS marquee_text text NOT NULL DEFAULT ''::text,
  ADD COLUMN IF NOT EXISTS marquee_color text NOT NULL DEFAULT 'gold'::text;

ALTER TABLE public.shop_settings
  DROP CONSTRAINT IF EXISTS shop_settings_marquee_color_check;
ALTER TABLE public.shop_settings
  ADD CONSTRAINT shop_settings_marquee_color_check
  CHECK (marquee_color = any (array['gold'::text, 'green'::text, 'red'::text, 'blue'::text]));
