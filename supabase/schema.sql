-- AcademiaPYQ Supabase Postgres Schema (Idempotent)
-- Paste into Supabase Dashboard -> SQL Editor -> Run

create extension if not exists "pgcrypto";

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject_code text default '',
  semester integer not null check (semester between 1 and 8),
  branch text not null default 'CSE',
  category text not null default 'PYQ',
  exam_type text not null default 'Other',
  course_type text default 'Core Theory',
  year integer default extract(year from now())::integer,
  file_url text not null,
  file_size bigint,
  tags text[] default '{}',
  status text not null default 'approved',
  uploader_name text default 'Student Contributor',
  uploader_role text default 'student',
  upvotes integer not null default 0,
  downloads integer not null default 0,
  views integer not null default 0,
  rating_sum integer not null default 0,
  rating_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_resources_branch_sem on public.resources (branch, semester);
create index if not exists idx_resources_category on public.resources (category);
create index if not exists idx_resources_subject_code on public.resources (subject_code);
create index if not exists idx_resources_status on public.resources (status);
create index if not exists idx_resources_upvotes on public.resources (upvotes desc);

create table if not exists public.resource_comments (
  id uuid primary key default gen_random_uuid(),
  resource_id text not null,
  author_name text not null default 'Student Contributor',
  text text not null,
  helpful_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_comments_resource_id on public.resource_comments (resource_id, created_at desc);

create table if not exists public.resource_reports (
  id uuid primary key default gen_random_uuid(),
  resource_id text not null,
  resource_title text default '',
  reason text not null,
  details text default '',
  status text not null default 'open',
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_status on public.resource_reports (status, created_at desc);

-- Create public Storage bucket for uploaded PDFs/notes
insert into storage.buckets (id, name, public)
values ('pyq-files', 'pyq-files', true)
on conflict (id) do nothing;
