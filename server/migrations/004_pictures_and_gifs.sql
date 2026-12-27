-- Profile pictures people upload. Pictures from Google stay a link in users.photo_url.
create table user_photos (
  user_id text primary key references users (id) on delete cascade,
  -- Part of the picture's address. A new picture gets a new one, so nobody keeps seeing the old one.
  key text not null unique,
  jpeg bytea not null
);

-- GIFs sent from someone's own device.
create table gifs (
  id text primary key,
  owner_id text not null references users (id) on delete cascade,
  gif bytea not null,
  created_at timestamptz not null default now()
);

-- For a GIF, the text is its address and size, like "/api/gifs/<id>#320x240".
alter table messages
  drop constraint messages_kind_check,
  add constraint messages_kind_check check (kind in ('text', 'sticker', 'nudge', 'gif'));
