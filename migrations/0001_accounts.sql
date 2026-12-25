-- Accounts, typing results and feedback. Times are milliseconds since 1970 (UTC).

create table users (
  id text primary key,
  display_name text not null default '',
  email text not null default '',
  role text not null default 'user' check (role in ('user', 'admin')),
  status text not null default 'active' check (status in ('active', 'suspended')),
  -- Which version of the Terms and Privacy pages the person agreed to, and when.
  agreed_version text not null,
  agreed_at integer not null,
  created_at integer not null,
  updated_at integer not null,
  last_active_at integer not null
);
create index users_last_active on users (last_active_at);

-- Who the person is at Google. Never matched by email, because an email can change hands.
create table oauth_accounts (
  provider text not null check (provider in ('google')),
  provider_sub text not null,
  user_id text not null references users (id) on delete cascade,
  created_at integer not null,
  primary key (provider, provider_sub)
);
create index oauth_accounts_user on oauth_accounts (user_id);

-- Only a hash of the cookie is kept, so a copy of this table cannot be used to sign in.
create table sessions (
  token_hash text primary key,
  user_id text not null references users (id) on delete cascade,
  created_at integer not null,
  last_seen_at integer not null,
  expires_at integer not null
);
create index sessions_user on sessions (user_id, created_at);
create index sessions_expiry on sessions (expires_at);

-- Google sign-in tokens that were already used, so that nobody can send one twice.
create table used_logins (
  token_hash text primary key,
  expires_at integer not null
);
create index used_logins_expiry on used_logins (expires_at);

create table typing_results (
  user_id text not null references users (id) on delete cascade,
  id text not null,
  at_ms integer not null,
  mode text not null,
  duration_sec integer not null,
  raw_wpm integer not null,
  net_wpm integer not null,
  accuracy real not null,
  correct_chars integer not null,
  incorrect_chars integer not null,
  total_chars integer not null,
  consistency integer not null,
  tip text not null default '',
  weak_keys text not null default '[]',
  primary key (user_id, id)
) without rowid;
create index typing_results_newest on typing_results (user_id, at_ms desc);

create table key_stats (
  user_id text not null references users (id) on delete cascade,
  key_id text not null,
  correct integer not null default 0,
  incorrect integer not null default 0,
  correct_ms real not null default 0,
  samples text not null default '[]',
  outcomes text not null default '[]',
  primary key (user_id, key_id)
) without rowid;

create table feedback_reports (
  id text primary key,
  user_id text references users (id) on delete set null,
  category text not null
    check (category in ('bug', 'typing_test', 'login', 'performance', 'feature', 'general')),
  description text not null,
  contact_email text,
  status text not null default 'new'
    check (status in ('new', 'under_review', 'in_progress', 'resolved', 'closed')),
  email_status text not null default 'pending'
    check (email_status in ('pending', 'sent', 'failed', 'off', 'skipped')),
  created_at integer not null,
  updated_at integer not null,
  closed_at integer
);
create index feedback_newest on feedback_reports (created_at desc);
create index feedback_user on feedback_reports (user_id);
create index feedback_closed on feedback_reports (closed_at);

-- Private notes that only an administrator can read.
create table report_notes (
  id text primary key,
  report_id text not null references feedback_reports (id) on delete cascade,
  author_id text references users (id) on delete set null,
  body text not null,
  created_at integer not null
);
create index report_notes_report on report_notes (report_id, created_at);

-- What administrators did. Holds ids and actions only, never the text of a report.
create table admin_audit (
  id text primary key,
  admin_id text not null,
  action text not null,
  target text not null,
  detail text not null default '',
  created_at integer not null
);
create index admin_audit_newest on admin_audit (created_at desc);
