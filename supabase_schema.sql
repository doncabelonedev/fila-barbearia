-- SQL Schema for BarberQueue
-- Run this in your Supabase SQL Editor

-- 1. Customers Table
create table IF NOT EXISTS public.customers (
  id uuid not null default gen_random_uuid (),
  name text not null,
  phone text not null,
  created_at timestamp with time zone null default now(),
  constraint customers_pkey primary key (id),
  constraint customers_phone_key unique (phone)
) TABLESPACE pg_default;

-- 2. Queue Table
create table IF NOT EXISTS public.queue (
  id uuid not null default gen_random_uuid (),
  code text not null,
  customer_id uuid null,
  position integer not null,
  status text null default 'waiting'::text,
  created_at timestamp with time zone null default now(),
  service_start timestamp with time zone null,
  service_end timestamp with time zone null,
  notified_near boolean null,
  notified_next boolean null default false,
  last_update_sent_at timestamp with time zone null,
  last_sent_eta integer null,
  service_duration integer null default 30,
  parent_queue_id uuid null,
  selected_services text[] null default '{}'::text[],
  is_manual boolean null default false,
  joined_notified_at timestamp with time zone null,
  constraint queue_pkey primary key (id),
  constraint queue_customer_id_fkey foreign KEY (customer_id) references customers (id) on delete CASCADE,
  constraint queue_parent_queue_id_fkey foreign KEY (parent_queue_id) references queue (id)
) TABLESPACE pg_default;

-- 3. Services Table (History)
create table IF NOT EXISTS public.services (
  id uuid not null default gen_random_uuid (),
  customer_id uuid null,
  duration_minutes integer not null,
  created_at timestamp with time zone null default now(),
  constraint services_pkey primary key (id),
  constraint services_customer_id_fkey foreign KEY (customer_id) references customers (id) on delete set null
) TABLESPACE pg_default;

-- 4. Barbershop Schedule
create table IF NOT EXISTS public.barbershop_schedule (
  id uuid not null default gen_random_uuid (),
  weekday integer not null,
  open_time time without time zone null,
  close_time time without time zone null,
  is_closed boolean null default false,
  pre_opening_minutes smallint not null default 0,
  constraint barbershop_schedule_pkey primary key (id),
  constraint barbershop_schedule_weekday_key unique (weekday)
) TABLESPACE pg_default;

-- 5. Schedule Exceptions
create table IF NOT EXISTS public.schedule_exceptions (
  id uuid not null default gen_random_uuid (),
  date date not null,
  open_time time without time zone null,
  close_time time without time zone null,
  is_closed boolean null default false,
  pre_opening_minutes smallint not null default 0,
  constraint schedule_exceptions_pkey primary key (id),
  constraint schedule_exceptions_date_key unique (date)
) TABLESPACE pg_default;

-- 6. Shop Settings
create table IF NOT EXISTS public.shop_settings (
  id uuid not null default gen_random_uuid (),
  manual_status text null default 'auto'::text,
  updated_at timestamp with time zone null default now(),
  whatsapp_number text null default '+5521999062880'::text,
  theme text null default 'light'::text,
  shop_name text null default 'BarberQueue'::text,
  logo_url text null,
  webhook_url text null,
  campaign_webhook_url text null,
  tracking_url_base text null,
  base_queue_time smallint null,
  max_queue_time text null,
  is_lunch_paused boolean not null default false,
  is_pre_opening boolean not null default false,
  pre_opening_minutes smallint not null default 0,
  -- Temas sazonais (V06). Calendário em src/lib/seasonalTheme.ts.
  christmas_theme_enabled boolean not null default true,
  new_year_theme_enabled boolean not null default true,
  -- Letreiro do topo do site (V07). Cores em src/lib/marquee.ts.
  marquee_enabled boolean not null default false,
  marquee_text text not null default ''::text,
  marquee_color text not null default 'gold'::text,
  constraint shop_settings_pkey primary key (id),
  constraint shop_settings_manual_status_check check (
    (
      manual_status = any (array['auto'::text, 'open'::text, 'closed'::text])
    )
  ),
  constraint shop_settings_marquee_color_check check (
    (marquee_color = any (array['gold'::text, 'green'::text, 'red'::text, 'blue'::text]))
  ),
  constraint theme_check check (
    (theme = any (array['light'::text, 'dark'::text]))
  )
) TABLESPACE pg_default;

-- 7. Campaigns Table (rascunhos e enviadas unificados via is_draft)
create table IF NOT EXISTS public.campaigns (
  id uuid not null default gen_random_uuid (),
  title text not null,
  message text not null,
  is_draft boolean not null default false,
  selected_contact_ids text[] null default '{}'::text[],
  recipient_count integer not null default 0,
  send_status text null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint campaigns_pkey primary key (id),
  constraint campaigns_send_status_check check (
    (send_status is null) or (send_status = any (array['sending'::text, 'completed'::text, 'failed'::text]))
  )
) TABLESPACE pg_default;

-- 7b. Campaign Recipients Table (fila de envio + pendências)
-- O site grava 'pending'; o n8n marca sent/error/invalid_number e, no fim, apaga os 'sent'.
-- Depois do envio só sobram contatos com problema, resolvidos pelo barbeiro na tela.
create table IF NOT EXISTS public.campaign_recipients (
  id uuid not null default gen_random_uuid (),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  customer_id uuid null references public.customers (id) on delete set null,
  nome text not null,
  numero text not null,
  status text not null default 'pending'::text,
  error_message text null,
  sent_at timestamp with time zone null,
  created_at timestamp with time zone not null default now(),
  constraint campaign_recipients_pkey primary key (id),
  constraint campaign_recipients_status_check check (
    (status = any (array['pending'::text, 'sent'::text, 'error'::text, 'invalid_number'::text]))
  )
) TABLESPACE pg_default;

create index IF NOT EXISTS idx_campaign_recipients_campaign_status
  on public.campaign_recipients (campaign_id, status);

-- 8. Barber Services Table (catálogo de serviços configurável)
create table IF NOT EXISTS public.barber_services (
  id text not null,
  label text not null,
  duration_minutes integer not null default 30,
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamp with time zone null default now(),
  constraint barber_services_pkey primary key (id),
  constraint barber_services_duration_check check (duration_minutes > 0)
) TABLESPACE pg_default;

-- 8.1 Agent Prompt Versions (prompt do agente de WhatsApp, histórico append-only)
-- Versão vigente = a mais recente. Guarda só a base de conhecimento editada
-- no admin; o n8n a insere no meio do prompt fixo do agente.
create table IF NOT EXISTS public.agent_prompt_versions (
  id uuid not null default gen_random_uuid (),
  content text not null,
  created_at timestamp with time zone not null default now(),
  constraint agent_prompt_versions_pkey primary key (id),
  constraint agent_prompt_versions_content_check check (length(trim(content)) > 0)
) TABLESPACE pg_default;

-- 9. Row Level Security (RLS) Policies
-- Pattern: RLS enabled + full_access policy ALL to anon (matches production)

ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "full_access_customers" ON public.customers
  FOR ALL TO anon USING (true) WITH CHECK (true);

ALTER TABLE public.queue ENABLE ROW LEVEL SECURITY;
CREATE POLICY "full_access_queue" ON public.queue
  FOR ALL TO anon USING (true) WITH CHECK (true);

ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "full_access_services" ON public.services
  FOR ALL TO anon USING (true) WITH CHECK (true);

ALTER TABLE public.barbershop_schedule ENABLE ROW LEVEL SECURITY;
CREATE POLICY "full_access_schedule" ON public.barbershop_schedule
  FOR ALL TO anon USING (true) WITH CHECK (true);

ALTER TABLE public.schedule_exceptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "full_access_schedule_exceptions" ON public.schedule_exceptions
  FOR ALL TO anon USING (true) WITH CHECK (true);

ALTER TABLE public.shop_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "full_access_shop_settings" ON public.shop_settings
  FOR ALL TO anon USING (true) WITH CHECK (true);

ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "full_access_campaigns" ON public.campaigns
  FOR ALL TO anon USING (true) WITH CHECK (true);

ALTER TABLE public.campaign_recipients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "full_access_campaign_recipients" ON public.campaign_recipients
  FOR ALL TO anon USING (true) WITH CHECK (true);

ALTER TABLE public.barber_services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "full_access_barber_services" ON public.barber_services
  FOR ALL TO anon USING (true) WITH CHECK (true);

ALTER TABLE public.agent_prompt_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "full_access_agent_prompt_versions" ON public.agent_prompt_versions
  FOR ALL TO anon USING (true) WITH CHECK (true);

-- Enable Realtime for Queue table
ALTER PUBLICATION supabase_realtime ADD TABLE queue;
ALTER PUBLICATION supabase_realtime ADD TABLE barbershop_schedule;
ALTER PUBLICATION supabase_realtime ADD TABLE schedule_exceptions;
ALTER PUBLICATION supabase_realtime ADD TABLE shop_settings;
ALTER PUBLICATION supabase_realtime ADD TABLE barber_services;
ALTER PUBLICATION supabase_realtime ADD TABLE campaign_recipients;

-- Initial Shop Settings Data
INSERT INTO "public"."shop_settings" ("id", "manual_status", "updated_at", "whatsapp_number", "theme", "shop_name", "logo_url", "webhook_url", "tracking_url_base", "base_queue_time", "max_queue_time") VALUES ('8af2b68d-f970-41b2-b5ef-32b086db69bd', 'auto', '2026-03-29 20:21:17.552291+00', '+5521999062880', 'dark', 'Don Cabellone', 'https://mgvkygjydujtoqubgwmc.supabase.co/storage/v1/object/public/logos/logo-1776533077248.jpg', 'https://n8ndes.ltech.app.br/webhook/notificacao', 'https://www.doncabellone.com.br/', 30, '19:00');

-- Initial Schedule Data
INSERT INTO "public"."barbershop_schedule" ("id", "weekday", "open_time", "close_time", "is_closed") VALUES ('303420a2-bfa2-4be4-83d7-357a7496261f', 3, '09:00:00', '18:00:00', false), ('37f400ad-63a1-4535-ad06-b82ab141b83c', 5, '09:00:00', '18:00:00', false), ('3bec7d66-7b91-45b0-b26f-c3ccf281d4e1', 0, '17:04:00', '22:04:00', true), ('40cbf2d7-d3a7-4f77-9f10-a6bcca7b382d', 2, '09:00:00', '18:00:00', false), ('46d09e45-6176-454d-95fc-e5568a9eb851', 4, '09:00:00', '18:00:00', false), ('c6bb2f17-5df3-4ca3-9bf9-28e0c79383c6', 1, '09:00:00', '19:00:00', true), ('ec0f195f-3a9a-441f-892c-538814970443', 6, '08:00:00', '17:00:00', false);

-- Initial Barber Services Data
INSERT INTO public.barber_services (id, label, duration_minutes, display_order, is_active) VALUES
  ('cabelo', 'Cabelo', 30, 0, true),
  ('barba', 'Barba', 30, 1, true),
  ('pezinho', 'Só o pezinho', 10, 2, true),
  ('sobrancelha', 'Sobrancelha', 5, 3, true)
ON CONFLICT (id) DO NOTHING;

-- Initial Agent Prompt (base de conhecimento, mesmo texto da V05).
-- As regras fixas do agente ficam no systemMessage do nó no n8n.
INSERT INTO public.agent_prompt_versions (content)
SELECT $prompt$DADOS DA BARBEARIA
Nome: Don Cabellone Barbearia
Nome do barbeiro: Wagner
Endereço: Rua Andrócles, 137, Curicica, Jacarepaguá, na esquina com a Rua Catargo
WhatsApp (preferência por ligação): (21) 99906-2880
Fila virtual: https://doncabellone.com.br
Instagram: https://www.instagram.com/doncabellone
Avaliações no Google: https://share.google/kVwkFq8OfJrTKQuRi

HORÁRIO DE FUNCIONAMENTO
Terça a sexta: 09h às 18h
Sábado: 08h às 17h
Domingo e segunda: fechado
Feriados: normalmente das 08h às 12h, mas eventualmente pode fechar. Para confirmar um feriado específico, use a MENSAGEM PADRÃO.

SERVIÇOS E PREÇOS
Corte masculino: R$ 35,00
Barba: R$ 25,00
Barba na maquininha: R$ 15,00
Pezinho: R$ 15,00
Sobrancelha: R$ 5,00
Tempo médio de corte: 30 minutos
Tempo médio de atendimento: entre 30 minutos e 1 hora

CORTES
Fazemos: corte masculino, degradê, corte social, moicano e riscos simples.
Não fazemos: corte totalmente na tesoura, pigmentação, tintura, descoloração ("nevou") e toalha quente.
Como são feitos: máquina nas laterais, acabamento com máquina, tesoura apenas no topo quando necessário.

CORTE INFANTIL
Atendemos crianças somente a partir de 6 anos.

PLANO DE ASSINATURA
Não trabalhamos com plano de assinatura.

FORMAS DE PAGAMENTO
Pix, cartão de crédito, cartão de débito e dinheiro.
Chave Pix: (21) 99906-2880 (banco Mercado Pago)

PRODUTOS À VENDA
Pomada modeladora: R$ 30,00
Balm para barba: R$ 25,00
Óleo para barba: R$ 25,00
Kit cabelo: R$ 45,00
Kit barba: R$ 45,00

BEBIDAS
Coca-Cola 2L: R$ 13,00
Coca-Cola lata: R$ 6,00
Coca-Cola KS: R$ 5,00
Guaravita: R$ 2,50
Água sem gás: R$ 3,00
Água com gás: R$ 4,00
Água 1,5L: R$ 5,00
Sacolé: R$ 5,00

LANCHES
Amendoim: R$ 1,00
Freegells: R$ 2,00
Mentos: R$ 3,00
Doces: R$ 2,50
Torcida: R$ 4,00
Trakinas: R$ 4,00

ESTRUTURA
Wi-Fi e banheiro disponíveis. Acompanhantes são permitidos.


—-
Obs: Dia 20/11/2026(feriado) não funcionaremos.$prompt$
WHERE NOT EXISTS (SELECT 1 FROM public.agent_prompt_versions);
