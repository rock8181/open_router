-- Supabase SQL Editor에서 실행: https://supabase.com/dashboard/project/gevxrauppwzowskzhxct/sql/new
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  root text not null,
  path text not null,
  title text,
  content text,
  html text,
  tags text[] default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (root, path)
);

alter table public.documents enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='documents' and policyname='documents_select_auth') then
    execute 'create policy documents_select_auth on public.documents for select to authenticated using (true)';
  end if;
end
$$;

create index if not exists documents_root_path_idx on public.documents(root, path);
create index if not exists documents_tags_idx on public.documents using gin(tags);

-- 확인
select count(*) as table_exists from information_schema.tables where table_schema='public' and table_name='documents';