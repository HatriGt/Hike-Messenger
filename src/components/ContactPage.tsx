import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Ban, BellOff, ChevronRight, FileText, Link2, MapPin, Palette, Search, Trash2 } from 'lucide-react';
import { useBack } from '../hooks/useBack';
import { useNow } from '../hooks/useNow';
import { useShared } from '../hooks/useShared';
import { movePage, onPhone } from '../motion';
import { changeSettings, deleteChat } from '../services/chat';
import { countShared, type SharedCounts, type SharedKind } from '../services/shared';
import type { Chat, Contact, Message } from '../types';
import { formatDay, formatPresence, linksIn } from '../utils';
import { MediaTile } from './Attachment';
import Avatar from './Avatar';
import Dialog from './Dialog';
import { NudgeIcon } from './Nudge';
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
  onNudge: () => void;
  /** Goes to a message in the chat. */
  onShow: (messageId: string) => void;
  /** The chat has just been deleted. */
  onDeleted: () => void;
}

const Action: React.FC<{ label: string; icon: React.ReactNode; disabled?: boolean; onClick: () => void }> = ({ label, icon, disabled, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="flex flex-col items-center gap-1.5 rounded-2xl bg-soft pb-2.5 pt-3 text-sm font-medium transition duration-200 ease-out-expo hover:brightness-95 active:scale-95 disabled:opacity-50 dark:hover:brightness-110"
  >
    <span className="flex h-6 items-center text-link">{icon}</span>
    {label}
  </button>
);

const ROWS: { kind: SharedKind; label: string; Icon: typeof FileText }[] = [
  { kind: 'files', label: 'Documents', Icon: FileText },
  { kind: 'links', label: 'Links', Icon: Link2 },
  { kind: 'places', label: 'Places', Icon: MapPin },
];

const isShared: Record<SharedKind, (message: Message) => boolean> = {
  media: ({ kind }) => kind === 'photo' || kind === 'video',
  files: ({ kind }) => kind === 'file',
  links: ({ kind, text }) => kind === 'text' && linksIn(text).length > 0,
  places: ({ kind }) => kind === 'location',
};

/** Everything about one person and the chat with them. Next to the chat on a wide screen, over it on others. */
const ContactPage: React.FC<ContactPageProps> = ({ myUid, contact, chat, online, onClose, onSearch, onTheme, onNudge, onShow, onDeleted }) => {
  const now = useNow();
  const { id, displayName, username, photoURL } = contact;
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
  const [asking, setAsking] = useState<'block' | 'delete' | null>(null);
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

  const total = counts.media + counts.files + counts.links + counts.places;
  const presence = chat.blocked ? 'Blocked' : formatPresence(contact, now);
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

      <div className="no-scrollbar h-full overflow-y-auto overscroll-contain" onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 190)}>
        {/* The chat's own background, so every person's page looks like their chat. */}
        <div data-theme={chat.theme} aria-hidden className="chat-theme chat-canvas relative h-44 overflow-hidden">
          <ThemeScene key={chat.theme} theme={chat.theme} />
        </div>
        <div className="relative -mt-6 rounded-t-3xl bg-surface px-4 pb-[max(2rem,env(safe-area-inset-bottom))]">
          <div className="-mt-1 flex flex-col items-center text-center">
            <button
              ref={faceRef}
              type="button"
              disabled={!photoURL}
              onClick={() => setViewing(faceRef.current?.querySelector('img') ?? null)}
              aria-label={photoURL ? `Open ${first}’s picture` : undefined}
              className="contact-face -mt-16 flex rounded-full ring-4 ring-surface transition duration-200 ease-out-expo enabled:active:scale-95"
            >
              <Avatar name={displayName} photoURL={photoURL} className="h-32 w-32 rounded-full text-5xl" />
            </button>
            <h2 className="mt-3 max-w-full text-2xl font-bold leading-tight tracking-tight [overflow-wrap:anywhere]">{displayName}</h2>
            <p className="mt-1 text-muted">{[username && `@${username}`, presence].filter(Boolean).join('  ·  ')}</p>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <Action label="Search" icon={<Search size={22} />} onClick={onSearch} />
            <Action label="Theme" icon={<Palette size={22} />} disabled={chat.blocked} onClick={onTheme} />
            <Action label="Nudge" icon={<NudgeIcon size={25} />} disabled={chat.blocked || !online} onClick={onNudge} />
          </div>
          {error && (
            <p role="alert" className="mt-4 text-center text-sm font-medium text-danger">
              {error}
            </p>
          )}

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
            <button type="button" onClick={() => (chat.blocked ? change({ blocked: false }, `${first} wasn’t unblocked. Try again.`) : setAsking('block'))} className="flex min-h-14 w-full items-center gap-3 text-left text-danger">
              <Ban size={20} aria-hidden />
              <span className="min-w-0 truncate">{chat.blocked ? `Unblock ${displayName}` : `Block ${displayName}`}</span>
            </button>
            {chat.messages.length > 0 && (
              <button type="button" onClick={() => setAsking('delete')} className="flex min-h-14 w-full items-center gap-3 text-left text-danger">
                <Trash2 size={20} aria-hidden /> Delete chat
              </button>
            )}
          </div>
        </div>
      </div>

      {shared && <SharedPage contact={contact} myUid={myUid} start={shared} newest={newest} onShow={onShow} onClose={closeShared} />}
      {viewing && <PhotoViewer from={viewing} alt={displayName} onClose={() => setViewing(null)} />}
      {asking && (
        <Dialog title={asking === 'block' ? `Block ${first}?` : 'Delete this chat?'} onClose={closeAsking}>
          <p className="-mt-1 text-muted">
            {asking === 'block'
              ? 'You won’t be able to message or nudge each other, or see each other’s posts, stories and last seen. You can unblock them here any time.'
              : `All messages and files disappear for you, and can’t be brought back. ${first} keeps their copy.`}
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
                setAsking(null);
                change({ blocked: true }, `${first} wasn’t blocked. Try again.`);
              }}
            >
              {asking === 'block' ? 'Block' : 'Delete'}
            </button>
          </div>
        </Dialog>
      )}
    </aside>
  );
};

export default ContactPage;
