-- À coller dans Supabase > SQL Editor, une seule fois.
-- Base créée avec une version précédente ? Exécute seulement :
--   alter table public.events add column if not exists closed boolean not null default false;
--   alter table public.events add column if not exists album boolean not null default false;
--   alter table public.events add column if not exists plan text;
--   alter table public.events add column if not exists expires_at timestamptz;
--   alter table public.photos add column if not exists size bigint;
--   alter table public.photos drop constraint photos_ext_check;
--   alter table public.photos add constraint photos_ext_check check (ext in ('jpg','png','webp','mp4','mov','webm'));
create table public.events (
  id uuid primary key,
  slug text not null unique,
  name text not null,
  admin_hash text not null,
  closed boolean not null default false,
  album boolean not null default false, -- album personnel : seul son propriétaire ajoute
  plan text, -- voir lib/plans.ts
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.photos (
  id uuid primary key,
  event_id uuid not null references public.events(id) on delete cascade,
  ext text not null check (ext in ('jpg','png','webp','mp4','mov','webm')),
  guest text,
  size bigint,
  hidden boolean not null default false,
  ready boolean not null default false,
  created_at timestamptz not null default now()
);
create index photos_event_idx on public.photos (event_id, created_at desc);

-- Aucune règle d'accès public : tout passe par le serveur Next.
alter table public.events enable row level security;
alter table public.photos enable row level security;
grant select, insert, update, delete on public.events, public.photos to service_role;

-- Les fichiers des photos ne sont pas chez Supabase : voir les variables R2_ dans .env.example.
