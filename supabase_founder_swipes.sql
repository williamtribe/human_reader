-- Founder swipe experiment schema
create type if not exists public.founder_dimension as enum (
  'vision',
  'tempo',
  'decision',
  'collaboration'
);

create table if not exists public.founder_question_bank (
  id text primary key,
  prompt text not null,
  context text,
  dimension public.founder_dimension not null,
  weight numeric default 1,
  polarity smallint default 1,
  created_at timestamptz default now()
);

create table if not exists public.founder_swipe_sessions (
  id uuid primary key default gen_random_uuid(),
  session_id text unique not null,
  participant_name text,
  kakao_id text,
  profile_id uuid references public.profiles (id),
  total_questions integer not null default 20,
  responded_questions integer not null default 0,
  archetype_code text,
  archetype_label text,
  summary_headline text,
  dimension_scores jsonb,
  created_at timestamptz default now(),
  completed_at timestamptz,
  metadata jsonb default '{}'::jsonb
);

create table if not exists public.founder_swipe_answers (
  id uuid primary key default gen_random_uuid(),
  session_id text not null references public.founder_swipe_sessions (session_id) on delete cascade,
  question_id text not null references public.founder_question_bank (id),
  question_order integer not null,
  dimension public.founder_dimension not null,
  answer text not null check (answer in ('yes', 'no')),
  polarity smallint not null default 1,
  response_ms integer,
  swipe_direction text check (swipe_direction in ('left', 'right')),
  participant_name text,
  kakao_id text,
  profile_id uuid references public.profiles (id),
  created_at timestamptz default now()
);

create index if not exists idx_founder_swipe_answers_session_id on public.founder_swipe_answers (session_id);
create index if not exists idx_founder_swipe_answers_dimension on public.founder_swipe_answers (dimension);
create index if not exists idx_founder_swipe_sessions_completed_at on public.founder_swipe_sessions (completed_at desc);

alter table if not exists public.founder_swipe_sessions enable row level security;
alter table if not exists public.founder_swipe_answers enable row level security;

create policy if not exists "Allow anonymous inserts" on public.founder_swipe_answers
  for insert
  with check (true);

create policy if not exists "Allow session owner read" on public.founder_swipe_answers
  for select
  using (true);

create policy if not exists "Allow anonymous session inserts" on public.founder_swipe_sessions
  for insert
  with check (true);

create policy if not exists "Allow session lookups" on public.founder_swipe_sessions
  for select
  using (true);

comment on table public.founder_swipe_answers is 'Raw swipe responses for the founder MBTI deck';
comment on table public.founder_swipe_sessions is 'Aggregated trait scores per swipe session';
