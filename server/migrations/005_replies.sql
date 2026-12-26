-- The message that this one answers. The server only accepts one from the same chat.
alter table messages add column reply_to text references messages (id) on delete set null;
create index messages_reply on messages (reply_to) where reply_to is not null;
