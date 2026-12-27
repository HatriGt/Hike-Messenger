-- Groups are chats with a name. Their ids start with "g-", so they never look like a person's.
alter table chats
  add column name text check (name <> ''),
  add column photo_url text not null default '',
  add check ((name is not null) = starts_with(id, 'g-'));

create table chat_photos (
  chat_id text primary key references chats (id) on delete cascade,
  key text not null unique,
  jpeg bytea not null
);

alter table chat_members
  add column joined_at timestamptz not null default now(),
  -- Someone who left keeps their row, because their messages belong to it.
  add column left_at timestamptz,
  add column admin boolean not null default false,
  -- How far the others are told this person has read. It stays behind while they hide that.
  add column shown_read_seq bigint not null default 0,
  add column pinned_at timestamptz,
  add column archived boolean not null default false,
  -- Marked as unread by hand.
  add column flagged boolean not null default false;
update chat_members set shown_read_seq = read_seq;

-- The two people of every one-to-one chat, seen from each side.
create view friends as
  select me.user_id, them.user_id as friend_id, me.chat_id,
    me.blocked or them.blocked as blocked,
    c.last_seq is not null as started,
    me.last_sent_at is not null as wrote,
    them.last_sent_at is not null as friend_wrote
  from chat_members me
    join chats c on c.id = me.chat_id and c.name is null
    join chat_members them on them.chat_id = c.id and them.user_id <> me.user_id;

alter table users
  add column about text not null default '' check (length(about) <= 140),
  add column hide_seen boolean not null default false,
  add column hide_read boolean not null default false,
  -- The row stays, so that the people they wrote to keep their chats.
  add column deleted_at timestamptz;

alter table messages
  add column edited_at timestamptz,
  add column forwarded boolean not null default false,
  drop constraint messages_kind_check,
  drop constraint messages_text_check,
  drop constraint messages_file_check,
  -- "deleted" is what is left of a message that was taken back. "system" says what happened in a group.
  add constraint messages_kind_check check (kind in ('text', 'sticker', 'nudge', 'gif', 'photo', 'video', 'file', 'voice', 'location', 'system', 'deleted')),
  add constraint messages_text_check check (case
    when kind in ('nudge', 'deleted') then text = ''
    when kind in ('photo', 'video', 'file', 'voice') then true
    else text <> ''
  end),
  add constraint messages_file_check check ((file_id is not null) = (kind in ('photo', 'video', 'file', 'voice')));

-- Messages that one person deleted only for themselves.
create table hidden_messages (
  message_id text not null references messages (id) on delete cascade,
  user_id text not null references users (id) on delete cascade,
  primary key (message_id, user_id)
);

create table stars (
  message_id text not null references messages (id) on delete cascade,
  user_id text not null references users (id) on delete cascade,
  primary key (user_id, message_id)
);
create index stars_message on stars (message_id);

do $$
declare rule record;
begin
  for rule in
    select conname from pg_constraint
    where conrelid = 'files'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%kind%'
  loop
    execute format('alter table files drop constraint %I', rule.conname);
  end loop;
end $$;
alter table files
  add constraint files_kind_check check (kind in ('photo', 'video', 'file', 'voice')),
  add constraint files_shape_check check (kind in ('file', 'voice') or (width > 0 and height > 0));

-- Browsers that want to hear about messages while the app is closed. Gone as soon as they are signed out.
create table push_subscriptions (
  endpoint text primary key,
  user_id text not null references users (id) on delete cascade,
  session bytea not null references sessions (token_hash) on delete cascade,
  p256dh text not null,
  auth text not null
);
create index push_subscriptions_user on push_subscriptions (user_id);
create index push_subscriptions_session on push_subscriptions (session);

-- Things the server makes up once and then keeps, such as its key for notifications.
create table server_values (
  name text primary key,
  value jsonb not null
);
