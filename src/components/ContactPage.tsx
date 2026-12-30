import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Archive, ArrowLeft, Ban, BellOff, ChevronRight, FileText, Link2, LogOut, MapPin, MessageCircle, Palette, Pencil, Phone, Search, ShieldCheck, ShieldOff, Trash2, UserMinus, UserPlus, Video } from 'lucide-react';
import { useBack } from '../hooks/useBack';
import { useNow } from '../hooks/useNow';
import { useShared } from '../hooks/useShared';
import { movePage, onPhone } from '../motion';
import { calls, startCall } from '../services/calls';
import { changeSettings, contactIn, deleteChat, isAdmin } from '../services/chat';
import { groupError, removeMember, setAdmin } from '../services/groups';
import { live } from '../services/live';
import { countShared, type SharedCounts, type SharedKind } from '../services/shared';
import type { Chat, Contact, Group, Message } from '../types';
import { formatDay, formatPresence, isActive, linksIn } from '../utils';
import { MediaTile } from './Attachment';
import Avatar from './Avatar';
import Dialog from './Dialog';
import { AddMembers, EditGroup } from './GroupDialogs';
import Menu, { type MenuItem } from './Menu';
import type { Place } from './MessageBubble';
import PhotoViewer from './PhotoViewer';
import SharedPage from './SharedPage';
import Switch from './Switch';
import ThemeScene from './ThemeScene';

interface ContactPageProps {
  myUid: string;
  contact: Contact;
  chat: Chat;
  online: boolean;
  onClose: () => void;
  onSearch: () => void;
  onTheme: () => void;
  /** Goes to a message in the chat. */
  onShow: (messageId: string) => void;
  onOpenChat: (id: string) => void;
  /** The chat has just been deleted. */
  onDeleted: () => void;
}

const Action: React.FC<{ label: string; icon: React.ReactNode; disabled?: boolean; onClick: () => void }> = ({ label, icon, disabled, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="flex flex-col items-center gap-1.5 rounded-2xl pb-2 pt-2.5 text-sm font-medium transition duration-200 ease-out-expo hover:bg-soft active:scale-95 disabled:opacity-50"
  >
    <span className="flex h-7 items-center text-link">{icon}</span>
    {label}
  </button>
);

const ROWS: { kind: SharedKind; label: string; Icon: typeof FileText }[] = [
  { kind: 'files', label: 'Documents', Icon: FileText },
  { kind: 'links', label: 'Links', Icon: Link2 },
  { kind: 'places', label: 'Places', Icon: MapPin },
];

/** Who is in a group. Admins can tap someone to manage them. */
const Members: React.FC<{ myUid: string; groupId: string; group: Group; onOpenChat: (id: string) => void; onError: (message: string) => void }> = ({ myUid, groupId, group, onOpenChat, onError }) => {
  const now = useNow();
  const contacts = live.use((state) => state.contacts);
  const [menu, setMenu] = useState<{ id: string; at: Place } | null>(null);
  const [adding, setAdding] = useState(false);
  const closeMenu = useCallback(() => setMenu(null), []);
  const manage = group.members.some(({ id, admin }) => admin && id === myUid);
  const members = group.members
    .map((member) => ({ ...member, person: contactIn({ contacts, found: {} }, member.id) }))
    .sort((a, b) => Number(b.id === myUid) - Number(a.id === myUid) || Number(b.admin) - Number(a.admin) || a.person.displayName.localeCompare(b.person.displayName));
  const held = menu && members.find(({ id }) => id === menu.id);
  const run = (action: () => Promise<unknown>) => () => {
    onError('');
    action().catch((e) => onError(groupError(e)));
  };
  const items: (MenuItem | false | null | undefined)[] = [
    held && { label: 'Message', Icon: MessageCircle, run: () => onOpenChat(held.id) },
    manage && held && { label: held.admin ? 'Remove as admin' : 'Make admin', Icon: held.admin ? ShieldOff : ShieldCheck, run: run(() => setAdmin(groupId, held.id, !held.admin)) },
    manage && held && { label: 'Remove from group', Icon: UserMinus, danger: true, run: run(() => removeMember(groupId, held.id)) },
  ];
  return (
    <>
      <h3 className="mt-7 text-lg font-semibold">
        {members.length} {members.length === 1 ? 'member' : 'members'}
      </h3>
      <ul className="mt-1">
        {manage && (
          <li>
            <button type="button" onClick={() => setAdding(true)} className="flex min-h-[3.75rem] w-full items-center gap-3 text-left font-medium text-link">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center">
                <UserPlus size={25} aria-hidden />
              </span>
              Add people
            </button>
          </li>
        )}
        {members.map(({ id, admin, person }) => (
          <li key={id}>
            <button
              type="button"
              disabled={id === myUid}
              onClick={(e) => {
                const box = e.currentTarget.getBoundingClientRect();
                setMenu({ id, at: { left: box.left + 56, right: box.right, top: box.top, bottom: box.bottom - 6 } });
              }}
              className="flex min-h-[3.75rem] w-full items-center gap-3 rounded-xl text-left transition-colors enabled:active:bg-soft"
            >
              <Avatar name={person.displayName} photoURL={person.photoURL} active={id !== myUid && isActive(person, now)} className="h-11 w-11 text-base" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{id === myUid ? 'You' : person.displayName}</span>
                {(person.about || person.username) && id !== myUid && <span className="block truncate text-sm text-muted">{person.about || `@${person.username}`}</span>}
              </span>
              {admin && <span className="shrink-0 text-sm text-muted">Admin</span>}
            </button>
          </li>
        ))}
      </ul>
      {held && menu && <Menu key={menu.id} at={menu.at} side="left" label={held.person.displayName} items={items.filter((item): item is MenuItem => !!item)} onClose={closeMenu} />}
      {adding && <AddMembers id={groupId} group={group} onClose={() => setAdding(false)} />}
    </>
  );
};

const isShared: Record<SharedKind, (message: Message) => boolean> = {
  media: ({ kind }) => kind === 'photo' || kind === 'video',
  files: ({ kind }) => kind === 'file',
  links: ({ kind, text }) => kind === 'text' && linksIn(text).length > 0,
  places: ({ kind }) => kind === 'location',
};

/** Everything about one person and the chat with them. Next to the chat on a wide screen, over it on others. */
const ContactPage: React.FC<ContactPageProps> = ({ myUid, contact, chat, online, onClose, onSearch, onTheme, onShow, onOpenChat, onDeleted }) => {
  const now = useNow();
  const inCall = calls.use((state) => !!state.active);
  const { id, displayName, username, photoURL, about } = contact;
  const { group } = chat;
  const [editing, setEditing] = useState(false);
  const first = displayName.split(' ')[0];
  const newest = chat.messages.reduce((seq, m) => (m.pending ? seq : Math.max(seq, m.seq)), 0);
  // What this device already has shows at once. The server then adds whatever is older.
  const known = useMemo(() => {
    const of = (kind: SharedKind) => chat.messages.filter((m) => !m.pending && isShared[kind](m));
    return { media: of('media').reverse(), counts: { media: of('media').length, files: of('files').length, links: of('links').reduce((sum, m) => sum + linksIn(m.text).length, 0), places: of('places').length } };
  }, [chat.messages]);
  const { items } = useShared(id, 'media', newest);
  const media = items ?? known.media;
  const [found, setFound] = useState<SharedCounts | null>(null);
  const counts = found ?? known.counts;
  const [shared, setShared] = useState<SharedKind | null>(null);
  const [asking, setAsking] = useState<'block' | 'delete' | 'leave' | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [viewing, setViewing] = useState<HTMLImageElement | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const faceRef = useRef<HTMLButtonElement>(null);
  useBack(true, onClose);

  useEffect(() => {
    let current = true;
    countShared(id).then((all) => current && setFound(all), () => undefined);
    return () => {
      current = false;
    };
  }, [id, newest]);

  const openShared = (kind: SharedKind) => (onPhone() ? movePage('push', () => setShared(kind), undefined, 'shared') : setShared(kind));
  const closeShared = useCallback(() => (onPhone() ? movePage('pop', () => setShared(null), undefined, 'shared') : setShared(null)), []);
  const closeAsking = useCallback(() => setAsking(null), []);

  const change = async (settings: Parameters<typeof changeSettings>[1], failed: string) => {
    setError('');
    try {
      await changeSettings(id, settings);
    } catch {
      setError(failed);
    }
  };
  const remove = async () => {
    setBusy(true);
    try {
      await deleteChat(id);
      onDeleted();
    } catch {
      setError('The chat wasn’t deleted. Try again.');
      setAsking(null);
      setBusy(false);
    }
  };

  const leave = async () => {
    setBusy(true);
    try {
      // The chat closes by itself once the server has told us.
      await removeMember(id, myUid);
    } catch (e) {
      setError(groupError(e));
      setAsking(null);
      setBusy(false);
    }
  };

  const total = counts.media + counts.files + counts.links + counts.places;
  const presence = group ? `Group of ${group.members.length}` : chat.blocked ? 'Blocked' : formatPresence(contact, now);
  const here = !group && !chat.blocked && isActive(contact, now);
  const back = (
    <button type="button" onClick={onClose} className={`icon-button ${scrolled ? '' : 'bg-surface/85 text-ink shadow-card backdrop-blur'}`} aria-label="Back to the chat">
      <ArrowLeft size={23} />
    </button>
  );

  return (
    <aside aria-label={`About ${displayName}`} className="contact-page chat-theme absolute inset-0 z-10 overflow-hidden bg-surface xl:relative xl:inset-auto xl:w-[25rem] xl:shrink-0 xl:border-l xl:border-line">
      <header className={`absolute inset-x-0 top-0 z-10 flex h-[var(--head)] items-center gap-2 px-1.5 pt-[env(safe-area-inset-top)] transition-colors duration-200 ${scrolled ? 'border-b border-line bg-surface' : ''}`}>
        {back}
        {scrolled && (
          <span aria-hidden className="fade-in flex min-w-0 items-center gap-2.5">
            <Avatar name={displayName} photoURL={photoURL} className="h-9 w-9 text-sm" />
            <span className="truncate text-[1.0625rem] font-semibold">{displayName}</span>
          </span>
        )}
      </header>

      <div className="no-scrollbar h-full overflow-y-auto overscroll-contain" onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 170)}>
        {/* The chat's own background, so every person's page looks like their chat. */}
        <div data-theme={chat.theme} aria-hidden className="chat-theme chat-canvas relative h-40 overflow-hidden">
          <ThemeScene key={chat.theme} theme={chat.theme} />
        </div>
        <div className="relative -mt-6 rounded-t-3xl bg-surface px-5 pb-[max(2rem,env(safe-area-inset-bottom))]">
          <div className="flex items-end justify-between gap-3">
            <button
              ref={faceRef}
              type="button"
              disabled={!photoURL}
              onClick={() => setViewing(faceRef.current?.querySelector('img') ?? null)}
              aria-label={photoURL ? `Open ${first}’s picture` : undefined}
              className="contact-face -mt-11 flex shrink-0 rounded-full ring-4 ring-surface transition duration-200 ease-out-expo enabled:active:scale-95"
            >
              <Avatar name={displayName} photoURL={photoURL} className="h-[5.5rem] w-[5.5rem] rounded-full text-3xl" />
            </button>
            <p className={`mb-1 flex min-w-0 items-center gap-1.5 text-sm font-medium ${here ? 'text-[#0b7a43] dark:text-[#5fd699]' : 'text-muted'}`}>
              {here && <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-current" />}
              <span className="truncate">{presence}</span>
            </p>
          </div>
          <h2 className="mt-3 text-[1.625rem] font-bold leading-tight tracking-tight [overflow-wrap:anywhere]">{displayName}</h2>
          {username && <p className="mt-0.5 text-muted">@{username}</p>}
          {about && <p className="mt-2 [overflow-wrap:anywhere]">{about}</p>}
          {isAdmin(chat) && (
            <button type="button" onClick={() => setEditing(true)} className="-ml-1 mt-1 flex min-h-11 items-center gap-2 px-1 text-sm font-medium text-link">
              <Pencil size={16} aria-hidden /> Edit name and picture
            </button>
          )}

          <div className="-mx-1.5 mt-4 grid grid-cols-4 gap-0.5 rounded-[1.25rem] border border-line p-1">
            <Action label="Call" icon={<Phone size={24} />} disabled={chat.blocked || !online || inCall} onClick={() => startCall(id, false)} />
            <Action label="Video" icon={<Video size={28} />} disabled={chat.blocked || !online || inCall} onClick={() => startCall(id, true)} />
            <Action label="Search" icon={<Search size={26} />} onClick={onSearch} />
            <Action label="Theme" icon={<Palette size={26} />} disabled={chat.blocked} onClick={onTheme} />
          </div>
          {error && (
            <p role="alert" className="mt-4 text-sm font-medium text-danger">
              {error}
            </p>
          )}

          {group && <Members myUid={myUid} groupId={id} group={group} onOpenChat={onOpenChat} onError={setError} />}

          <h3 className="mt-7 text-lg font-semibold">Shared</h3>
          {found && total === 0 && <p className="mt-1 text-muted">Photos, documents, links and places from this chat will show up here.</p>}
          {media.length > 0 && (
            <>
              <button type="button" onClick={() => openShared('media')} className="flex min-h-11 w-full items-center gap-1 text-left">
                <span className="flex-1">Photos and videos</span>
                <span className="tabular-nums text-muted">{counts.media}</span>
                <ChevronRight size={19} aria-hidden className="text-muted" />
              </button>
              <ul className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-2">
                {media.slice(0, 12).map((message) => (
                  <li key={message.id} className="w-[5.75rem] shrink-0 overflow-hidden rounded-xl">
                    {message.file && <MediaTile file={message.file} video={message.kind === 'video'} about={`${message.uid === myUid ? 'You' : first}, ${formatDay(message.createdAt, now)}`} />}
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="divide-y divide-line">
            {ROWS.filter(({ kind }) => counts[kind]).map(({ kind, label, Icon }) => (
              <button key={kind} type="button" onClick={() => openShared(kind)} className="flex min-h-14 w-full items-center gap-3 text-left">
                <Icon size={20} aria-hidden className="text-muted" />
                <span className="flex-1">{label}</span>
                <span className="-mr-2 tabular-nums text-muted">{counts[kind]}</span>
                <ChevronRight size={19} aria-hidden className="text-muted" />
              </button>
            ))}
          </div>

          <h3 className="mt-7 text-lg font-semibold">This chat</h3>
          <div className="mt-1 divide-y divide-line">
            <Switch label="Mute notifications" icon={<BellOff size={20} />} on={chat.muted} onToggle={() => change({ muted: !chat.muted }, 'That wasn’t saved. Try again.')} />
            <Switch label="Archive" icon={<Archive size={20} />} on={chat.archived} onToggle={() => change({ archived: !chat.archived, ...(!chat.archived && { pinned: false }) }, 'That wasn’t saved. Try again.')} />
            {!group && <button type="button" onClick={() => (chat.blocked ? change({ blocked: false }, `${first} wasn’t unblocked. Try again.`) : setAsking('block'))} className="flex min-h-14 w-full items-center gap-3 text-left text-danger">
              <Ban size={20} aria-hidden />
              <span className="min-w-0 truncate">{chat.blocked ? `Unblock ${displayName}` : `Block ${displayName}`}</span>
            </button>}
            {chat.messages.length > 0 && (
              <button type="button" onClick={() => setAsking('delete')} className="flex min-h-14 w-full items-center gap-3 text-left text-danger">
                <Trash2 size={20} aria-hidden /> Delete chat
              </button>
            )}
            {group && (
              <button type="button" onClick={() => setAsking('leave')} className="flex min-h-14 w-full items-center gap-3 text-left text-danger">
                <LogOut size={20} aria-hidden /> Leave group
              </button>
            )}
          </div>
        </div>
      </div>

      {shared && <SharedPage contact={contact} myUid={myUid} start={shared} newest={newest} onShow={onShow} onClose={closeShared} />}
      {viewing && <PhotoViewer from={viewing} alt={displayName} onClose={() => setViewing(null)} />}
      {editing && group && <EditGroup id={id} group={group} onClose={() => setEditing(false)} />}
      {asking && (
        <Dialog title={asking === 'block' ? `Block ${first}?` : asking === 'leave' ? 'Leave this group?' : 'Delete this chat?'} onClose={closeAsking}>
          <p className="-mt-1 text-muted">
            {asking === 'block'
              ? 'You won’t be able to message or nudge each other, or see each other’s posts, stories and last seen. You can unblock them here any time.'
              : asking === 'leave'
                ? `You won’t get messages from “${displayName}” any more, and it disappears from your chats. An admin can add you again.`
                : `All messages and files disappear for you, and can’t be brought back. ${group ? 'Others keep' : `${first} keeps`} their copy.`}
          </p>
          <div className="mt-5 flex gap-2.5">
            <button type="button" className="quiet-button flex-1" onClick={closeAsking}>
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              className="quiet-button flex-1 text-danger"
              onClick={() => {
                if (asking === 'delete') return remove();
                if (asking === 'leave') return leave();
                setAsking(null);
                change({ blocked: true }, `${first} wasn’t blocked. Try again.`);
              }}
            >
              {asking === 'block' ? 'Block' : asking === 'leave' ? 'Leave' : 'Delete'}
            </button>
          </div>
        </Dialog>
      )}
    </aside>
  );
};

export default ContactPage;
