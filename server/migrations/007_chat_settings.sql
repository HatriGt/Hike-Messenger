-- What each person has chosen for a chat. The other one isn't told.
alter table chat_members
  add column muted boolean not null default false,
  -- Doesn't want to hear from the other person.
  add column blocked boolean not null default false,
  -- They deleted the chat up to this message. The other person keeps their copy.
  add column cleared_seq bigint not null default 0;

create index messages_shared on messages (chat_id, kind, seq desc) where kind in ('photo', 'video', 'file', 'location');
