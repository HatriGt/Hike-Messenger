-- Chats become real rows with members, instead of being worked out from who wrote to whom.

create table chats (
  -- Both people's ids in order, so the same two people always share one chat.
  id text primary key,
  theme text not null default 'sky',
  -- The newest message. Null until someone writes.
  last_seq bigint,
  last_message_at timestamptz,
  created_at timestamptz not null default now()
);

create table chat_members (
  chat_id text not null references chats (id) on delete cascade,
  user_id text not null references users (id),
  -- Everything up to these messages has reached this person, and been read by them.
  delivered_seq bigint not null default 0,
  read_seq bigint not null default 0,
  -- When this person last wrote here. Null means never, so they haven't shown they know the other person.
  last_sent_at timestamptz,
  primary key (chat_id, user_id),
  check (read_seq <= delivered_seq)
);
create index chat_members_user on chat_members (user_id, chat_id);

alter table messages
  add column chat_id text,
  add column kind text not null default 'text';

-- "C" sorts plain ids the way the app does.
update messages set chat_id = least(sender_id collate "C", recipient_id) || '_' || greatest(sender_id collate "C", recipient_id);

insert into chats (id, last_seq, last_message_at, created_at)
  select chat_id, max(seq), max(created_at), min(created_at) from messages group by chat_id;
insert into chats (id, theme)
  select id, theme from rooms on conflict (id) do update set theme = excluded.theme;

insert into chat_members (chat_id, user_id)
  select chat_id, sender_id from messages
  union select chat_id, recipient_id from messages
  union select id, user_a from rooms
  union select id, user_b from rooms;
update chat_members c set
  read_seq = coalesce((select max(seq) from messages where chat_id = c.chat_id and recipient_id = c.user_id and read), 0),
  delivered_seq = coalesce((select max(seq) from messages where chat_id = c.chat_id and recipient_id = c.user_id and (delivered or read)), 0),
  last_sent_at = (select max(created_at) from messages where chat_id = c.chat_id and sender_id = c.user_id);

-- Stickers and nudges used to be written as text like ":sticker:hi:".
alter table messages drop constraint messages_text_check;
update messages set kind = 'nudge', text = '' where text = ':nudge:';
update messages set kind = 'sticker', text = substring(text from '^:sticker:([a-z]+):$') where text ~ '^:sticker:[a-z]+:$';

drop index messages_sender, messages_recipient;
alter table messages
  drop column recipient_id,
  drop column delivered,
  drop column read,
  alter column chat_id set not null,
  -- Only members can write in a chat.
  add foreign key (chat_id, sender_id) references chat_members (chat_id, user_id),
  add check (kind in ('text', 'sticker', 'nudge')),
  add check ((kind = 'nudge') = (text = ''));
create index messages_chat on messages (chat_id, seq desc);
drop table rooms;

-- Photos get their own table, so reading a list of posts never touches them.
create table post_photos (
  post_id text primary key references posts (id) on delete cascade,
  jpeg bytea not null
);
insert into post_photos select id, photo from posts where photo is not null;

alter table posts
  add column has_photo boolean not null default false,
  -- The background of a story made of words.
  add column style text not null default '',
  -- Stories have an end. Posts don't.
  add column expires_at timestamptz;
update posts set
  has_photo = photo is not null,
  expires_at = case when story then created_at + interval '24 hours' end;
alter table posts drop column photo, drop column story, add check (has_photo or text <> '');
create index posts_expiry on posts (expires_at) where expires_at is not null;

create table story_views (
  post_id text not null references posts (id) on delete cascade,
  user_id text not null references users (id),
  seen_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- True while a username was made up for someone who hasn't picked their own yet.
alter table users add column username_suggested boolean not null default false;
