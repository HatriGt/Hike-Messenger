-- Photos, videos and documents sent in chats. Their bytes are on disk, in FILES_DIR, under the same id.
create table files (
  id uuid primary key,
  owner_id text not null references users (id) on delete cascade,
  kind text not null check (kind in ('photo', 'video', 'file')),
  name text not null,
  type text not null,
  size integer not null check (size > 0),
  -- How much has arrived. It can only be sent once this is all of it.
  received integer not null default 0 check (received between 0 and size),
  width integer,
  height integer,
  seconds integer,
  -- A small JPEG of a photo or a video's first moment.
  preview bytea,
  created_at timestamptz not null default now(),
  check (kind = 'file' or (width > 0 and height > 0))
);
create index files_owner on files (owner_id);

-- The old rules about kinds and empty texts, whatever they are called.
do $$
declare rule record;
begin
  for rule in
    select conname from pg_constraint
    where conrelid = 'messages'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%nudge%'
  loop
    execute format('alter table messages drop constraint %I', rule.conname);
  end loop;
end $$;

alter table messages
  add column file_id uuid references files (id),
  add constraint messages_kind_check check (kind in ('text', 'sticker', 'nudge', 'gif', 'photo', 'video', 'file', 'location')),
  add constraint messages_text_check check (case
    when kind = 'nudge' then text = ''
    when kind in ('photo', 'video', 'file') then true
    else text <> ''
  end),
  add constraint messages_file_check check ((file_id is not null) = (kind in ('photo', 'video', 'file')));
create index messages_file on messages (file_id) where file_id is not null;
