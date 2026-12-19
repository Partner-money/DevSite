-- ShellForge Initial Database Schema (PostgreSQL / Supabase)
-- Включает таблицы, триггеры, индексы, Row Level Security (RLS) и приватный Storage-бакет.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Профили пользователей и серверная роль
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  role text not null default 'student' check (role in ('student', 'admin')),
  last_lesson_id uuid,
  last_viewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Вспомогательная функция проверки admin-роли на уровне БД (SECURITY DEFINER)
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
      and role = 'admin'
  );
$$;

-- Запрет повышения привилегий (role -> admin) через клиентские запросы
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    -- При вызове из REST/GraphQL от имени пользователя auth.role() равен 'authenticated' или 'anon'.
    -- Повышение роли разрешено только владельцу БД (SQL Editor) или через service_role.
    if coalesce(auth.role(), '') in ('authenticated', 'anon') then
      raise exception 'Forbidden: role changes must be performed via Supabase SQL Editor or service_role';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_escalation on public.profiles;
create trigger trg_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

-- Автосоздание профиля при регистрации в auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url',
    'student'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Универсальный триггер updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Категории, курсы, уроки, вложения
-- ---------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 80),
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 2 and 160),
  subtitle text,
  description text not null default '',
  difficulty text not null default 'beginner' check (difficulty in ('beginner', 'intermediate', 'advanced')),
  is_published boolean not null default false,
  sort_order integer not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_courses_updated_at on public.courses;
create trigger trg_courses_updated_at
  before update on public.courses
  for each row execute function public.set_updated_at();

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete set null,
  category_id uuid not null references public.categories(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 2 and 200),
  summary text not null default '',
  topics text[] not null default '{}',
  difficulty text not null default 'beginner' check (difficulty in ('beginner', 'intermediate', 'advanced')),
  youtube_url text,
  youtube_video_id text check (youtube_video_id is null or youtube_video_id ~ '^[A-Za-z0-9_-]{11}$'),
  duration_minutes integer check (duration_minutes is null or (duration_minutes >= 0 and duration_minutes <= 600)),
  content_markdown text not null default '',
  lab_goal text,
  lab_directory text,
  lab_instructions text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  sort_order integer not null default 0,
  author_id uuid references public.profiles(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_lessons_updated_at on public.lessons;
create trigger trg_lessons_updated_at
  before update on public.lessons
  for each row execute function public.set_updated_at();

-- Добавляем FK на profiles.last_lesson_id после создания lessons
do $$
begin
  if not exists (
    select 1 from information_schema.table_constraints
    where constraint_name = 'profiles_last_lesson_id_fkey'
      and table_name = 'profiles'
      and table_schema = 'public'
  ) then
    alter table public.profiles
      add constraint profiles_last_lesson_id_fkey
      foreign key (last_lesson_id) references public.lessons(id) on delete set null;
  end if;
end $$;

create table if not exists public.lesson_attachments (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  filename text not null check (char_length(filename) between 1 and 128),
  storage_path text not null unique,
  mime_type text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 26214400),
  file_role text not null default 'resource' check (file_role in ('setup', 'readme', 'cleanup', 'verify', 'archive', 'resource')),
  sha256_hash text check (sha256_hash is null or sha256_hash ~ '^[a-f0-9]{64}$'),
  description text,
  sort_order integer not null default 0,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 3. Прогресс, избранное и личные заметки
-- ---------------------------------------------------------------------------
create table if not exists public.user_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  completed_at timestamptz,
  last_opened_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

drop trigger if exists trg_user_progress_updated_at on public.user_progress;
create trigger trg_user_progress_updated_at
  before update on public.user_progress
  for each row execute function public.set_updated_at();

create table if not exists public.user_favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table if not exists public.user_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  content text not null default '' check (char_length(content) <= 20000),
  updated_at timestamptz not null default now(),
  unique (user_id, lesson_id)
);

drop trigger if exists trg_user_notes_updated_at on public.user_notes;
create trigger trg_user_notes_updated_at
  before update on public.user_notes
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 4. Индексы для производительности и фильтрации
-- ---------------------------------------------------------------------------
create index if not exists idx_categories_sort on public.categories(sort_order, name);
create index if not exists idx_courses_pub_cat on public.courses(is_published, category_id, sort_order);
create index if not exists idx_lessons_status_cat_sort on public.lessons(status, category_id, sort_order);
create index if not exists idx_lessons_course_sort on public.lessons(course_id, sort_order);
create index if not exists idx_lessons_difficulty on public.lessons(difficulty);
create index if not exists idx_lessons_topics_gin on public.lessons using gin (topics);
create index if not exists idx_attachments_lesson_sort on public.lesson_attachments(lesson_id, sort_order);
create index if not exists idx_user_progress_user_status on public.user_progress(user_id, status);
create index if not exists idx_user_favorites_user on public.user_favorites(user_id, created_at desc);
create index if not exists idx_user_notes_user on public.user_notes(user_id, updated_at desc);

-- ---------------------------------------------------------------------------
-- 5. Row Level Security (RLS)
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_attachments enable row level security;
alter table public.user_progress enable row level security;
alter table public.user_favorites enable row level security;
alter table public.user_notes enable row level security;

-- profiles
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- categories
drop policy if exists "categories_select_all" on public.categories;
create policy "categories_select_all"
  on public.categories for select
  using (true);

drop policy if exists "categories_admin_insert" on public.categories;
create policy "categories_admin_insert"
  on public.categories for insert
  with check (public.is_admin());

drop policy if exists "categories_admin_update" on public.categories;
create policy "categories_admin_update"
  on public.categories for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "categories_admin_delete" on public.categories;
create policy "categories_admin_delete"
  on public.categories for delete
  using (public.is_admin());

-- courses
drop policy if exists "courses_select_published_or_admin" on public.courses;
create policy "courses_select_published_or_admin"
  on public.courses for select
  using (is_published = true or public.is_admin());

drop policy if exists "courses_admin_insert" on public.courses;
create policy "courses_admin_insert"
  on public.courses for insert
  with check (public.is_admin());

drop policy if exists "courses_admin_update" on public.courses;
create policy "courses_admin_update"
  on public.courses for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "courses_admin_delete" on public.courses;
create policy "courses_admin_delete"
  on public.courses for delete
  using (public.is_admin());

-- lessons
drop policy if exists "lessons_select_published_or_admin" on public.lessons;
create policy "lessons_select_published_or_admin"
  on public.lessons for select
  using (status = 'published' or public.is_admin());

drop policy if exists "lessons_admin_insert" on public.lessons;
create policy "lessons_admin_insert"
  on public.lessons for insert
  with check (public.is_admin());

drop policy if exists "lessons_admin_update" on public.lessons;
create policy "lessons_admin_update"
  on public.lessons for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "lessons_admin_delete" on public.lessons;
create policy "lessons_admin_delete"
  on public.lessons for delete
  using (public.is_admin());

-- lesson_attachments
drop policy if exists "attachments_select_published_or_admin" on public.lesson_attachments;
create policy "attachments_select_published_or_admin"
  on public.lesson_attachments for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.lessons l
      where l.id = lesson_id and l.status = 'published'
    )
  );

drop policy if exists "attachments_admin_insert" on public.lesson_attachments;
create policy "attachments_admin_insert"
  on public.lesson_attachments for insert
  with check (public.is_admin());

drop policy if exists "attachments_admin_update" on public.lesson_attachments;
create policy "attachments_admin_update"
  on public.lesson_attachments for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "attachments_admin_delete" on public.lesson_attachments;
create policy "attachments_admin_delete"
  on public.lesson_attachments for delete
  using (public.is_admin());

-- user_progress
drop policy if exists "progress_own_all" on public.user_progress;
create policy "progress_own_all"
  on public.user_progress for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- user_favorites
drop policy if exists "favorites_own_all" on public.user_favorites;
create policy "favorites_own_all"
  on public.user_favorites for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- user_notes (приватны для владельца; даже админ не читает чужие заметки)
drop policy if exists "notes_own_all" on public.user_notes;
create policy "notes_own_all"
  on public.user_notes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 6. Приватный Storage-бакет для практических файлов
-- ---------------------------------------------------------------------------
-- Бакет закрыт (public = false). Скачивание идёт только через серверный маршрут
-- /api/attachments/[id]/download с заголовками Content-Disposition: attachment
-- и X-Content-Type-Options: nosniff.
insert into storage.buckets (id, name, public, file_size_limit)
values ('lesson-files', 'lesson-files', false, 26214400)
on conflict (id) do update
set public = false,
    file_size_limit = 26214400;

drop policy if exists "storage_lesson_files_admin_select" on storage.objects;
create policy "storage_lesson_files_admin_select"
  on storage.objects for select
  using (bucket_id = 'lesson-files' and public.is_admin());

drop policy if exists "storage_lesson_files_admin_insert" on storage.objects;
create policy "storage_lesson_files_admin_insert"
  on storage.objects for insert
  with check (bucket_id = 'lesson-files' and public.is_admin());

drop policy if exists "storage_lesson_files_admin_update" on storage.objects;
create policy "storage_lesson_files_admin_update"
  on storage.objects for update
  using (bucket_id = 'lesson-files' and public.is_admin())
  with check (bucket_id = 'lesson-files' and public.is_admin());

drop policy if exists "storage_lesson_files_admin_delete" on storage.objects;
create policy "storage_lesson_files_admin_delete"
  on storage.objects for delete
  using (bucket_id = 'lesson-files' and public.is_admin());
