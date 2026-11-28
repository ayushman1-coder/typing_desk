create table if not exists profiles (
  user_sub text primary key,
  email text not null default '',
  name text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists typing_sessions (
  id text primary key,
  user_sub text not null references profiles(user_sub) on delete cascade,
  at_ms bigint not null,
  mode text not null,
  duration_sec integer not null,
  raw_wpm integer not null,
  net_wpm integer not null,
  accuracy double precision not null,
  correct_chars integer not null,
  incorrect_chars integer not null,
  total_chars integer not null,
  consistency integer not null,
  tip text not null default '',
  weak_keys jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists typing_sessions_user_at_idx
  on typing_sessions (user_sub, at_ms desc);

create table if not exists key_stats (
  user_sub text not null references profiles(user_sub) on delete cascade,
  key_id text not null,
  correct integer not null default 0,
  incorrect integer not null default 0,
  correct_ms double precision not null default 0,
  samples jsonb not null default '[]'::jsonb,
  outcomes jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_sub, key_id)
);
