create table users (
  id text primary key,
  email text not null unique check (email = lower(email)),
  email_verified boolean not null default false,
  display_name text not null check (display_name <> ''),
  photo_url text not null default '',
  password_hash text,
  google_id text unique,
  created_at timestamptz not null default now(),
  last_seen timestamptz
);

-- Only hashes of tokens are stored, so a leaked database can't be used to sign in.
create table sessions (
  token_hash bytea primary key,
  user_id text not null references users (id) on delete cascade,
  expires_at timestamptz not null
);
create index sessions_user on sessions (user_id);

create table password_resets (
  token_hash bytea primary key,
  user_id text not null references users (id) on delete cascade,
  expires_at timestamptz not null
);

create table messages (
  id text primary key,
  seq bigint generated always as identity unique,
  sender_id text not null references users (id),
  recipient_id text not null references users (id),
  text text not null check (text <> ''),
  created_at timestamptz not null default now(),
  delivered boolean not null default false,
  read boolean not null default false,
  check (sender_id <> recipient_id)
);
create index messages_sender on messages (sender_id, seq desc);
create index messages_recipient on messages (recipient_id, seq desc);

create table reactions (
  message_id text not null references messages (id) on delete cascade,
  user_id text not null references users (id),
  emoji text not null,
  primary key (message_id, user_id)
);

create table rooms (
  id text primary key,
  user_a text not null references users (id),
  user_b text not null references users (id),
  theme text not null
);
create index rooms_a on rooms (user_a);
create index rooms_b on rooms (user_b);
