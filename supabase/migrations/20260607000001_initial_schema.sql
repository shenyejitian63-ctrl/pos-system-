-- ─────────────────────────────────────────────────────────────
--  POS System — Initial Schema
-- ─────────────────────────────────────────────────────────────

-- Extensions
create extension if not exists "pgcrypto";

-- ── menu_categories ───────────────────────────────────────────
create table if not exists menu_categories (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  display_order int  not null default 0,
  created_at    timestamptz not null default now()
);

-- ── menu_items ────────────────────────────────────────────────
create table if not exists menu_items (
  id          uuid primary key default gen_random_uuid(),
  category_id uuid not null references menu_categories(id) on delete cascade,
  name        text    not null,
  price       int     not null check (price >= 0),   -- 税抜
  tax_type    text    not null default 'standard' check (tax_type in ('standard','reduced')),
  is_available boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ── restaurant_tables ─────────────────────────────────────────
create table if not exists restaurant_tables (
  id       uuid primary key default gen_random_uuid(),
  name     text not null,
  capacity int  not null default 4,
  section  text not null default '',
  created_at timestamptz not null default now()
);

-- ── sessions ─────────────────────────────────────────────────
create table if not exists sessions (
  id          uuid primary key default gen_random_uuid(),
  table_id    uuid not null references restaurant_tables(id) on delete cascade,
  num_guests  int  not null default 1,
  status      text not null default 'open' check (status in ('open','closed','cancelled')),
  started_at  timestamptz not null default now(),
  closed_at   timestamptz,
  -- 1テーブルにつきオープンセッションは1つだけ
  constraint one_open_per_table exclude using btree (table_id with =) where (status = 'open')
);

-- ── order_items ───────────────────────────────────────────────
create table if not exists order_items (
  id           uuid primary key default gen_random_uuid(),
  session_id   uuid not null references sessions(id) on delete cascade,
  menu_item_id uuid not null references menu_items(id) on delete restrict,
  menu_name    text not null,      -- スナップショット
  unit_price   int  not null,      -- スナップショット（税抜）
  tax_type     text not null default 'standard',
  quantity     int  not null default 1 check (quantity > 0),
  notes        text,
  ordered_at   timestamptz not null default now(),
  -- UPSERT用ユニーク制約
  constraint order_items_session_menu_unique unique (session_id, menu_item_id)
);

-- ── table_status VIEW ─────────────────────────────────────────
create or replace view table_status as
select
  t.id,
  t.name,
  t.capacity,
  t.section,
  case when s.id is null then 'available' else 'occupied' end as status,
  s.id          as session_id,
  s.num_guests,
  s.started_at
from restaurant_tables t
left join sessions s on s.table_id = t.id and s.status = 'open';

-- ── close_session RPC ─────────────────────────────────────────
create or replace function close_session(p_session_id uuid)
returns void language plpgsql as $$
begin
  update sessions
  set status = 'closed', closed_at = now()
  where id = p_session_id and status = 'open';
end;
$$;

-- ─────────────────────────────────────────────────────────────
--  Seed data
-- ─────────────────────────────────────────────────────────────

-- カテゴリ
insert into menu_categories (id, name, display_order) values
  ('c1000000-0000-0000-0000-000000000001', 'ドリンク',     1),
  ('c1000000-0000-0000-0000-000000000002', 'フード',       2),
  ('c1000000-0000-0000-0000-000000000003', 'デザート',     3)
on conflict do nothing;

-- メニュー
insert into menu_items (category_id, name, price, tax_type, is_available) values
  -- ドリンク
  ('c1000000-0000-0000-0000-000000000001', '生ビール',         550, 'standard', true),
  ('c1000000-0000-0000-0000-000000000001', '瓶ビール',         600, 'standard', true),
  ('c1000000-0000-0000-0000-000000000001', 'ハイボール',       480, 'standard', true),
  ('c1000000-0000-0000-0000-000000000001', 'レモンサワー',     480, 'standard', true),
  ('c1000000-0000-0000-0000-000000000001', '梅酒ロック',       450, 'standard', true),
  ('c1000000-0000-0000-0000-000000000001', '赤ワイン(グラス)', 550, 'standard', true),
  ('c1000000-0000-0000-0000-000000000001', '白ワイン(グラス)', 550, 'standard', true),
  ('c1000000-0000-0000-0000-000000000001', 'ソフトドリンク',   300, 'reduced',  true),
  ('c1000000-0000-0000-0000-000000000001', 'ウーロン茶',       300, 'reduced',  true),
  -- フード
  ('c1000000-0000-0000-0000-000000000002', '枝豆',             350, 'standard', true),
  ('c1000000-0000-0000-0000-000000000002', '唐揚げ',           650, 'standard', true),
  ('c1000000-0000-0000-0000-000000000002', 'ポテトフライ',     500, 'standard', true),
  ('c1000000-0000-0000-0000-000000000002', '焼き鳥(5本)',      750, 'standard', true),
  ('c1000000-0000-0000-0000-000000000002', '刺身盛り合わせ',  1200, 'standard', true),
  ('c1000000-0000-0000-0000-000000000002', 'シーザーサラダ',   600, 'standard', true),
  ('c1000000-0000-0000-0000-000000000002', 'ピザ(マルゲリータ)',900,'standard', true),
  ('c1000000-0000-0000-0000-000000000002', '〆の焼きおにぎり', 350, 'standard', true),
  ('c1000000-0000-0000-0000-000000000002', 'ラーメン',         750, 'standard', true),
  -- デザート
  ('c1000000-0000-0000-0000-000000000003', 'バニラアイス',     350, 'standard', true),
  ('c1000000-0000-0000-0000-000000000003', 'チーズケーキ',     480, 'standard', true),
  ('c1000000-0000-0000-0000-000000000003', '抹茶パフェ',       550, 'standard', true)
on conflict do nothing;

-- テーブル（12卓）
insert into restaurant_tables (id, name, capacity, section) values
  ('t1000000-0000-0000-0000-000000000001', '1番テーブル',  4, 'ホール'),
  ('t1000000-0000-0000-0000-000000000002', '2番テーブル',  4, 'ホール'),
  ('t1000000-0000-0000-0000-000000000003', '3番テーブル',  4, 'ホール'),
  ('t1000000-0000-0000-0000-000000000004', '4番テーブル',  4, 'ホール'),
  ('t1000000-0000-0000-0000-000000000005', '5番テーブル',  6, 'ホール'),
  ('t1000000-0000-0000-0000-000000000006', '6番テーブル',  6, 'ホール'),
  ('t1000000-0000-0000-0000-000000000007', 'カウンター1',  1, 'カウンター'),
  ('t1000000-0000-0000-0000-000000000008', 'カウンター2',  1, 'カウンター'),
  ('t1000000-0000-0000-0000-000000000009', 'カウンター3',  1, 'カウンター'),
  ('t1000000-0000-0000-0000-000000000010', 'カウンター4',  1, 'カウンター'),
  ('t1000000-0000-0000-0000-000000000011', '個室A',        8, '個室'),
  ('t1000000-0000-0000-0000-000000000012', '個室B',       10, '個室')
on conflict do nothing;
