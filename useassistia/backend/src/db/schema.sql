-- Schema Supabase/Postgres para o MVP UseAssistIA.
create extension if not exists "pgcrypto";

do $$ begin
  create type profile_language as enum ('pt-BR', 'en');
exception when duplicate_object then null; end $$;

do $$ begin
  create type profile_country as enum ('BR', 'PT', 'OTHER');
exception when duplicate_object then null; end $$;

do $$ begin
  create type client_status as enum ('new', 'warm', 'hot', 'closed', 'lost');
exception when duplicate_object then null; end $$;

do $$ begin
  create type client_source as enum ('whatsapp', 'manual', 'website');
exception when duplicate_object then null; end $$;

do $$ begin
  create type conversation_channel as enum ('whatsapp');
exception when duplicate_object then null; end $$;

do $$ begin
  create type message_direction as enum ('inbound', 'outbound');
exception when duplicate_object then null; end $$;

do $$ begin
  create type message_type as enum ('text', 'audio', 'location', 'image', 'unknown');
exception when duplicate_object then null; end $$;

do $$ begin
  create type automation_trigger as enum ('new_message', 'out_of_hours', 'appointment_reminder', 'follow_up');
exception when duplicate_object then null; end $$;

do $$ begin
  create type appointment_status as enum ('pending', 'confirmed', 'cancelled', 'completed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type subscription_plan as enum ('free', 'basic', 'pro', 'agency');
exception when duplicate_object then null; end $$;

create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null,
  profession text not null,
  company_name text,
  language profile_language not null default 'pt-BR',
  country profile_country not null default 'BR',
  whatsapp_number text,
  timezone text not null default 'America/Sao_Paulo',
  working_hours_start time not null default '09:00',
  working_hours_end time not null default '18:00',
  working_days jsonb not null default '["mon","tue","wed","thu","fri"]'::jsonb,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  name text not null default 'Lead WhatsApp',
  phone text not null,
  email text,
  status client_status not null default 'new',
  source client_source not null default 'whatsapp',
  notes text,
  last_contact_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, phone)
);

create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  channel conversation_channel not null default 'whatsapp',
  external_conversation_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, client_id, channel)
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  profile_id uuid not null references profiles(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  direction message_direction not null,
  content text not null,
  message_type message_type not null default 'text',
  external_message_id text,
  metadata jsonb not null default '{}'::jsonb,
  sent_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists automations (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  trigger automation_trigger not null,
  is_active boolean not null default true,
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, trigger)
);

create table if not exists appointments (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  title text not null,
  scheduled_at timestamptz not null,
  location text,
  status appointment_status not null default 'pending',
  reminder_24h_sent boolean not null default false,
  reminder_1h_sent boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists subscriptions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references profiles(id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text,
  plan subscription_plan not null default 'free',
  status text not null default 'trialing',
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_user_id on profiles(user_id);
create index if not exists idx_clients_profile_status on clients(profile_id, status);
create index if not exists idx_clients_profile_phone on clients(profile_id, phone);
create index if not exists idx_conversations_profile_client on conversations(profile_id, client_id);
create index if not exists idx_messages_conversation_sent_at on messages(conversation_id, sent_at desc);
create index if not exists idx_messages_profile_client_sent_at on messages(profile_id, client_id, sent_at desc);
create index if not exists idx_automations_profile_trigger on automations(profile_id, trigger);
create index if not exists idx_appointments_profile_scheduled_at on appointments(profile_id, scheduled_at);
create index if not exists idx_subscriptions_stripe_customer on subscriptions(stripe_customer_id);
create index if not exists idx_subscriptions_stripe_subscription on subscriptions(stripe_subscription_id);

drop trigger if exists trg_profiles_updated_at on profiles;
create trigger trg_profiles_updated_at before update on profiles for each row execute function set_updated_at();
drop trigger if exists trg_clients_updated_at on clients;
create trigger trg_clients_updated_at before update on clients for each row execute function set_updated_at();
drop trigger if exists trg_conversations_updated_at on conversations;
create trigger trg_conversations_updated_at before update on conversations for each row execute function set_updated_at();
drop trigger if exists trg_automations_updated_at on automations;
create trigger trg_automations_updated_at before update on automations for each row execute function set_updated_at();
drop trigger if exists trg_appointments_updated_at on appointments;
create trigger trg_appointments_updated_at before update on appointments for each row execute function set_updated_at();
drop trigger if exists trg_subscriptions_updated_at on subscriptions;
create trigger trg_subscriptions_updated_at before update on subscriptions for each row execute function set_updated_at();

alter table profiles enable row level security;
alter table clients enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table automations enable row level security;
alter table appointments enable row level security;
alter table subscriptions enable row level security;

drop policy if exists "profiles_select_own" on profiles;
create policy "profiles_select_own" on profiles for select using (auth.uid() = user_id);
drop policy if exists "profiles_insert_own" on profiles;
create policy "profiles_insert_own" on profiles for insert with check (auth.uid() = user_id);
drop policy if exists "profiles_update_own" on profiles;
create policy "profiles_update_own" on profiles for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "clients_own_profile" on clients;
create policy "clients_own_profile" on clients for all
using (exists (select 1 from profiles p where p.id = clients.profile_id and p.user_id = auth.uid()))
with check (exists (select 1 from profiles p where p.id = clients.profile_id and p.user_id = auth.uid()));

drop policy if exists "conversations_own_profile" on conversations;
create policy "conversations_own_profile" on conversations for all
using (exists (select 1 from profiles p where p.id = conversations.profile_id and p.user_id = auth.uid()))
with check (exists (select 1 from profiles p where p.id = conversations.profile_id and p.user_id = auth.uid()));

drop policy if exists "messages_own_profile" on messages;
create policy "messages_own_profile" on messages for all
using (exists (select 1 from profiles p where p.id = messages.profile_id and p.user_id = auth.uid()))
with check (exists (select 1 from profiles p where p.id = messages.profile_id and p.user_id = auth.uid()));

drop policy if exists "automations_own_profile" on automations;
create policy "automations_own_profile" on automations for all
using (exists (select 1 from profiles p where p.id = automations.profile_id and p.user_id = auth.uid()))
with check (exists (select 1 from profiles p where p.id = automations.profile_id and p.user_id = auth.uid()));

drop policy if exists "appointments_own_profile" on appointments;
create policy "appointments_own_profile" on appointments for all
using (exists (select 1 from profiles p where p.id = appointments.profile_id and p.user_id = auth.uid()))
with check (exists (select 1 from profiles p where p.id = appointments.profile_id and p.user_id = auth.uid()));

drop policy if exists "subscriptions_own_profile" on subscriptions;
create policy "subscriptions_own_profile" on subscriptions for select
using (exists (select 1 from profiles p where p.id = subscriptions.profile_id and p.user_id = auth.uid()));
