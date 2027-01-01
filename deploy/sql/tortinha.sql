-- Jarvis da Tortinha. Só o servidor (service key) acessa: RLS ligado e sem política.
create table if not exists public.tortinha_config (id boolean primary key default true check (id), dados jsonb not null default '{}');
create table if not exists public.tortinha_conversas (
  id text primary key, nome text not null default '', falas jsonb not null default '[]', qtd int not null default 0,
  endereco text not null default '', lat double precision, lng double precision, pagamento text not null default '',
  calado_ate timestamptz, atualizado_em timestamptz not null default now());
create table if not exists public.tortinha_pedidos (
  id text primary key, conversa text not null, nome text not null default '', qtd int not null check (qtd > 0), total numeric not null,
  endereco text not null default '', lat double precision, lng double precision, pagamento text not null default '',
  status text not null check (status in ('confirmado','saiu','entregue','cancelado')), prazo_min int not null, visto boolean not null default false,
  criado_em timestamptz not null default now(), saiu_em timestamptz);
create index if not exists tortinha_pedidos_status on public.tortinha_pedidos (status);
create index if not exists tortinha_conversas_atualizado on public.tortinha_conversas (atualizado_em);
alter table public.tortinha_config enable row level security;
alter table public.tortinha_conversas enable row level security;
alter table public.tortinha_pedidos enable row level security;
alter table public.tortinha_conversas add column if not exists comprovante text not null default '';
alter table public.tortinha_pedidos add column if not exists comprovante text not null default '';
alter table public.tortinha_conversas add column if not exists modo text not null default 'auto' check (modo in ('auto','sugerir','off'));
alter table public.tortinha_conversas add column if not exists fixo boolean not null default false;
alter table public.tortinha_conversas add column if not exists sugestao text not null default '';
alter table public.tortinha_conversas add column if not exists troca boolean not null default false;
alter table public.tortinha_pedidos add column if not exists troca boolean not null default false;
-- Só o identificador de quem já falava com o dono, sem texto nenhum.
create table if not exists public.tortinha_conhecidos (id text primary key, criado_em timestamptz not null default now());
alter table public.tortinha_conhecidos enable row level security;
