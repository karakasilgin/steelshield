-- SteelShield · Supabase (Postgres) şeması
-- Supabase → SQL Editor'de bir kez çalıştırın. Tekrar çalıştırmak güvenlidir.
-- Herkes OKUYABİLİR (anon), yazma yalnızca service key ile (GitHub Action) yapılır.

create table if not exists measures (
  id text primary key,               -- ölçü kimliği (ID)
  notice text,                       -- Case / notice
  importer text, importer_name text,
  targets text, category text, product text, hs text, type text,
  duty_min numeric, duty_max numeric, rate_text text,
  status text, effective date, expiry date, updated date,
  agency text, source_link text, summary text
);

create table if not exists company_rates (
  id bigserial primary key,
  measure_id text references measures(id) on delete cascade,
  notice text, importer text, entity text, origin text,
  rate text, all_others text, other_fields text
);

create table if not exists timeline (
  id bigserial primary key,
  measure_id text references measures(id) on delete cascade,
  notice text, event_date date, event text
);

create table if not exists wto_cases (
  id bigserial primary key,
  type text, reporter text, exporter text, product_group text,
  in_force_from date, to_date date, init_year int, wto_ref text
);

create table if not exists news (
  url text primary key,
  published timestamptz not null,
  category text, lang text, headline text not null,
  publisher text, collected timestamptz default now()
);
create index if not exists news_published_idx on news (published desc);
create index if not exists news_category_idx on news (category);

-- Güvenlik: RLS açık, anon yalnızca okur
do $$
declare t text;
begin
  foreach t in array array['measures','company_rates','timeline','wto_cases','news'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "public read" on %I', t);
    execute format('create policy "public read" on %I for select to anon using (true)', t);
  end loop;
end $$;

-- Hesaplar: profiles (kullanici profili) ve signup_usage (kayit hiz siniri, yalnizca service key)
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  company text check (char_length(company) <= 120),
  created timestamptz not null default now(),
  updated timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy profiles_select_own on public.profiles for select to authenticated using (user_id = auth.uid());
create policy profiles_insert_own on public.profiles for insert to authenticated with check (user_id = auth.uid());
create policy profiles_update_own on public.profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create table if not exists public.signup_usage (id bigint generated always as identity primary key, ip_hash text not null, created timestamptz not null default now());
alter table public.signup_usage enable row level security;
-- auth.users insert trigger (handle_new_user) profil satirini otomatik olusturur; ayrintisi migration "profiles_and_signup_usage".

-- Wall-E ogrenme: ogretilen cevaplar (inceleme kapisi: status=pending -> approved) ve cevapsiz soru kaydi.
-- Uygulanan migration: walle_learning. Onay yalnizca proje sahibi tarafindan SQL ile yapilir:
--   update public.walle_taught set status='approved', reviewed_at=now() where id=<id>;
-- Duzeltme: source_url kisiti {4,250} (Postgres regex tekrar siniri 255). Baslangic icerigi: uretim yollari ve HS fasil bilgileri, kaynakli, status=approved.
