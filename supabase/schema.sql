-- ============================================================================
-- VOZES — Schema Completo, Políticas RLS, Storage Privado e Papel de Admin
-- Execute este script no SQL Editor do seu projeto Supabase (em uma única vez).
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Perfis de usuários e controle de administrador
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Atualiza automaticamente o campo updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Cria perfil automaticamente ao cadastrar usuário no Auth.
-- IMPORTANTE: is_admin SEMPRE começa como false. Nenhuma conta vira admin sozinha.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, is_admin)
  values (
    new.id,
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(coalesce(new.email, ''), '@', 1)),
    false
  )
  on conflict (id) do update
  set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Impede que qualquer usuário autenticado altere o próprio campo is_admin via API/cliente.
-- Alterações de is_admin só funcionam pelo SQL Editor do Supabase (onde auth.uid() é null).
create or replace function public.prevent_admin_role_change()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null and new.is_admin is distinct from old.is_admin then
    raise exception 'Operação não permitida: o papel de administrador só pode ser definido no painel SQL do Supabase.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_admin_role_change on public.profiles;
create trigger trg_prevent_admin_role_change
  before update on public.profiles
  for each row execute function public.prevent_admin_role_change();

-- Função auxiliar segura usada pelas políticas RLS
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and is_admin = true
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Caso você já tenha criado algum usuário no Auth antes de rodar este SQL,
-- garante que ele tenha um registro na tabela profiles (com is_admin = false).
insert into public.profiles (id, email, full_name, is_admin)
select
  u.id,
  u.email,
  coalesce(nullif(trim(u.raw_user_meta_data->>'full_name'), ''), split_part(coalesce(u.email, ''), '@', 1)),
  false
from auth.users u
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 2. Tabelas de Músicas e Guias Vocais
-- ----------------------------------------------------------------------------
create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) > 0),
  interpreter text,
  original_key text,
  bpm integer check (bpm is null or (bpm >= 30 and bpm <= 260)),
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  lyrics text,
  main_audio_path text,
  main_audio_filename text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_songs_updated_at on public.songs;
create trigger trg_songs_updated_at
  before update on public.songs
  for each row execute function public.set_updated_at();

create table if not exists public.song_guides (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references public.songs(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  audio_path text not null,
  audio_filename text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- Índices para busca e ordenação
create index if not exists idx_songs_created_at on public.songs (created_at desc);
create index if not exists idx_songs_title on public.songs (title);
create index if not exists idx_song_guides_song_order on public.song_guides (song_id, sort_order, created_at);

-- ----------------------------------------------------------------------------
-- 3. Row Level Security (RLS)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.songs enable row level security;
alter table public.song_guides enable row level security;

-- Políticas de profiles
drop policy if exists "Perfis: usuário lê o próprio ou admin lê todos" on public.profiles;
create policy "Perfis: usuário lê o próprio ou admin lê todos"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Perfis: usuário atualiza apenas próprio nome" on public.profiles;
create policy "Perfis: usuário atualiza apenas próprio nome"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Políticas de songs (leitura para autenticados; escrita somente admin)
drop policy if exists "Músicas: leitura para usuários autenticados" on public.songs;
create policy "Músicas: leitura para usuários autenticados"
  on public.songs
  for select
  to authenticated
  using (true);

drop policy if exists "Músicas: inserção apenas para administrador" on public.songs;
create policy "Músicas: inserção apenas para administrador"
  on public.songs
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Músicas: edição apenas para administrador" on public.songs;
create policy "Músicas: edição apenas para administrador"
  on public.songs
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Músicas: exclusão apenas para administrador" on public.songs;
create policy "Músicas: exclusão apenas para administrador"
  on public.songs
  for delete
  to authenticated
  using (public.is_admin());

-- Políticas de song_guides (leitura para autenticados; escrita somente admin)
drop policy if exists "Guias: leitura para usuários autenticados" on public.song_guides;
create policy "Guias: leitura para usuários autenticados"
  on public.song_guides
  for select
  to authenticated
  using (true);

drop policy if exists "Guias: inserção apenas para administrador" on public.song_guides;
create policy "Guias: inserção apenas para administrador"
  on public.song_guides
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Guias: edição apenas para administrador" on public.song_guides;
create policy "Guias: edição apenas para administrador"
  on public.song_guides
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Guias: exclusão apenas para administrador" on public.song_guides;
create policy "Guias: exclusão apenas para administrador"
  on public.song_guides
  for delete
  to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. Bucket Privado no Supabase Storage e Políticas de Acesso
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'song-audio',
  'song-audio',
  false,
  26214400, -- 25 MB em bytes
  array[
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/x-wav',
    'audio/wave',
    'audio/mp4',
    'audio/x-m4a',
    'audio/aac',
    'audio/ogg'
  ]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Storage áudios: leitura para autenticados" on storage.objects;
create policy "Storage áudios: leitura para autenticados"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'song-audio' and auth.role() = 'authenticated');

drop policy if exists "Storage áudios: envio apenas para administrador" on storage.objects;
create policy "Storage áudios: envio apenas para administrador"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'song-audio' and public.is_admin());

drop policy if exists "Storage áudios: atualização apenas para administrador" on storage.objects;
create policy "Storage áudios: atualização apenas para administrador"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'song-audio' and public.is_admin())
  with check (bucket_id = 'song-audio' and public.is_admin());

drop policy if exists "Storage áudios: exclusão apenas para administrador" on storage.objects;
create policy "Storage áudios: exclusão apenas para administrador"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'song-audio' and public.is_admin());

-- ============================================================================
-- 5. COMO MARCAR A SUA CONTA ÚNICA COMO ADMINISTRADORA (EXECUTE DEPOIS)
-- ============================================================================
-- 1) Crie o seu usuário em Authentication > Users > Add user no painel do Supabase.
-- 2) Veja o UUID (User UID) copiado lá, ou rode o SELECT abaixo para listar os usuários:
--
--    select id, email, created_at from auth.users order by created_at desc;
--
-- 3) Substitua SEU-UUID-AQUI pelo UUID da sua conta e rode APENAS este comando:
--
--    update public.profiles
--    set is_admin = true
--    where id = 'SEU-UUID-AQUI';
--
-- 4) Confira que apenas a sua conta está marcada como true:
--
--    select id, email, is_admin from public.profiles;
-- ============================================================================
