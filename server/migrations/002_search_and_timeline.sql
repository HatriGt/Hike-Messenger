alter table users
  add column username text unique check (username ~ '^[a-z][a-z0-9_.]{2,19}$'),
  add column phone text unique check (phone ~ '^\+[1-9][0-9]{7,14}$');

-- A story is a photo that disappears after a day.
create table posts (
  id text primary key,
  seq bigint generated always as identity unique,
  author_id text not null references users (id),
  story boolean not null default false,
  text text not null default '',
  photo bytea,
  created_at timestamptz not null default now(),
  check (photo is not null or (text <> '' and not story))
);
create index posts_author on posts (author_id, seq desc);

create table likes (
  post_id text not null references posts (id) on delete cascade,
  user_id text not null references users (id),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table comments (
  id text primary key,
  seq bigint generated always as identity unique,
  post_id text not null references posts (id) on delete cascade,
  author_id text not null references users (id),
  text text not null check (text <> ''),
  created_at timestamptz not null default now()
);
create index comments_post on comments (post_id, seq);
