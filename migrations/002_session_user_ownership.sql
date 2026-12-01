-- Prevent session id collisions across users: scope uniqueness to (user_sub, id).
-- Existing rows keep working; new inserts must match the owner on conflict.

alter table typing_sessions drop constraint if exists typing_sessions_pkey;

alter table typing_sessions
  add constraint typing_sessions_pkey primary key (user_sub, id);

create unique index if not exists typing_sessions_id_user_uidx
  on typing_sessions (id, user_sub);
