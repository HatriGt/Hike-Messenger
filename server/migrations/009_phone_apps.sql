-- The phone apps can't use cookies. Their pictures and sounds are opened with a second key, which can't do anything else.
alter table sessions add column media_hash bytea unique;

-- Phones that want to hear about messages while Hike is closed.
create table phones (
  token text primary key,
  user_id text not null references users (id) on delete cascade,
  session bytea not null references sessions (token_hash) on delete cascade
);
create index phones_user on phones (user_id);
create index phones_session on phones (session);
