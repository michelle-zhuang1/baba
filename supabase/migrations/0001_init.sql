create extension if not exists "pgcrypto";

create table chapters (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  theme_key text not null unique,
  content_zh text not null default '',
  content_en text not null default '',
  completeness text not null default 'thin' check (completeness in ('thin', 'developing', 'rich')),
  order_index integer not null default 0,
  source_session_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table sessions (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  transcript jsonb not null default '[]',
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table photos (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references chapters(id) on delete cascade,
  url text not null,
  caption text,
  created_at timestamptz not null default now()
);

create index photos_chapter_id_idx on photos(chapter_id);
