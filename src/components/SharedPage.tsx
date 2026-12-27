import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Link2, MessageSquareText } from 'lucide-react';
import { useBack } from '../hooks/useBack';
import { useNow } from '../hooks/useNow';
import { useShared } from '../hooks/useShared';
import { mapLink, readPlace } from '../place';
import { fileSrc, formatSize } from '../services/files';
import type { SharedKind } from '../services/shared';
import type { Contact, Message } from '../types';
import { formatDay, formatMonth, linksIn, motionOk } from '../utils';
import { MediaTile, Paper } from './Attachment';
import Download from './Download';
import MapView from './MapView';

const TABS: { kind: SharedKind; label: string; none: string }[] = [
  { kind: 'media', label: 'Media', none: 'No photos or videos yet' },
  { kind: 'files', label: 'Docs', none: 'No documents yet' },
  { kind: 'links', label: 'Links', none: 'No links yet' },
  { kind: 'places', label: 'Places', none: 'No locations yet' },
];

interface ItemProps {
  message: Message;
  /** Who sent it and when. */
  about: string;
  onShow: (id: string) => void;
}

const Row: React.FC<ItemProps & { href: string; name?: string; picture: React.ReactNode; title: string; detail: string }> = ({ message, about, onShow, href, name, picture, title, detail }) => {
  const row = 'flex min-w-0 flex-1 items-center gap-3.5 rounded-xl py-3';
  const words = (
    <>
      {picture}
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 font-medium leading-snug [overflow-wrap:anywhere]">{title}</span>
        <span className="block truncate text-sm text-muted">{detail}</span>
        <span className="block truncate text-sm text-muted">{about}</span>
      </span>
    </>
  );
  return (
  <li className="flex items-center gap-1 pl-4 pr-1.5">
    {name ? (
      <Download id={message.file?.id} src={href} name={name} size={20} className={row}>
        {(state) => (
          <>
            {words}
            <span className="flex shrink-0 text-muted">{state}</span>
          </>
        )}
      </Download>
    ) : (
      <a href={href} target="_blank" rel="noopener noreferrer" className={row}>
        {words}
      </a>
    )}
    <button type="button" className="icon-button" onClick={() => onShow(message.id)} aria-label={`Show ${title} in the chat`} title="Show in chat">
      <MessageSquareText size={20} />
    </button>
  </li>
  );
};

const hostOf = (link: string) => {
  try {
    return new URL(link).hostname.replace(/^www\./, '');
  } catch {
    return link;
  }
};

const Item: React.FC<ItemProps & { kind: SharedKind }> = ({ kind, ...rest }) => {
  const { message, about, onShow } = rest;
  const { file, text } = message;
  if (kind === 'media') return file && <li><MediaTile file={file} video={message.kind === 'video'} about={about} /></li>;
  if (kind === 'files') {
    return file && <Row {...rest} href={fileSrc(file.id)} name={file.name} picture={<Paper name={file.name} />} title={file.name} detail={formatSize(file.size)} />;
  }
  if (kind === 'links') {
    return linksIn(text).map((link, i) => (
      <Row
        key={i}
        {...rest}
        href={link}
        picture={
          <span className="flex h-11 w-11 shrink-0 items-center justify-center text-link">
            <Link2 size={24} aria-hidden />
          </span>
        }
        title={hostOf(link)}
        detail={link.replace(/^https?:\/\/(www\.)?/, '')}
      />
    ));
  }
  const place = readPlace(text);
  return (
    place && (
      <li>
        <a href={mapLink(place)} target="_blank" rel="noopener noreferrer" aria-label={`Open the location from ${about} in Maps`} className="block">
          <MapView place={place} className="h-32 rounded-2xl" />
        </a>
        <span className="flex items-center">
          <span className="min-w-0 flex-1 truncate pl-1 text-sm text-muted">{about}</span>
          <button type="button" className="icon-button" onClick={() => onShow(message.id)} aria-label={`Show the location from ${about} in the chat`} title="Show in chat">
            <MessageSquareText size={18} />
          </button>
        </span>
      </li>
    )
  );
};

const LISTS: Record<SharedKind, string> = {
  media: 'grid grid-cols-3 gap-0.5',
  files: 'divide-y divide-line',
  links: 'divide-y divide-line',
  places: 'grid grid-cols-2 gap-x-3 gap-y-1 px-4',
};

interface SharedPageProps {
  contact: Contact;
  myUid: string;
  /** The tab to begin with. */
  start: SharedKind;
  newest: number;
  onShow: (messageId: string) => void;
  onClose: () => void;
}

const Panel: React.FC<Pick<SharedPageProps, 'contact' | 'myUid' | 'newest' | 'onShow'> & { kind: SharedKind; none: string }> = ({ contact, myUid, newest, onShow, kind, none }) => {
  const { items, hasOlder, failed, more } = useShared(contact.id, kind, newest);
  const now = useNow();
  const endRef = useRef<HTMLDivElement>(null);
  // More of them load by themselves near the end.
  useEffect(() => {
    const end = endRef.current;
    if (!end || !hasOlder || failed) return;
    const watcher = new IntersectionObserver(([entry]) => entry.isIntersecting && more());
    watcher.observe(end);
    return () => watcher.disconnect();
  }, [hasOlder, failed, more]);

  const months = new Map<string, Message[]>();
  items?.forEach((message) => {
    const month = formatMonth(message.createdAt, now);
    months.set(month, [...(months.get(month) ?? []), message]);
  });
  return (
    <div>
      {[...months].map(([month, messages]) => (
        <section key={month}>
          <h3 className="px-4 pb-2 pt-4 text-sm font-semibold text-muted">{month}</h3>
          <ul className={LISTS[kind]}>
            {messages.map((message) => (
              <Item key={message.id} kind={kind} message={message} about={`${message.uid === myUid ? 'You' : contact.displayName.split(' ')[0]}, ${formatDay(message.createdAt, now)}`} onShow={onShow} />
            ))}
          </ul>
        </section>
      ))}
      {items && !items.length && <p className="px-6 pt-20 text-center text-muted">{none}</p>}
      <div ref={endRef} className="flex min-h-16 items-center justify-center pb-[env(safe-area-inset-bottom)]">
        {failed ? (
          <button type="button" className="quiet-button min-h-10 text-sm" onClick={more}>
            Didn’t load. Try again
          </button>
        ) : (
          (!items || hasOlder) && <span role="status" aria-label="Loading" className="h-5 w-5 animate-spin rounded-full border-2 border-link border-t-transparent" />
        )}
      </div>
    </div>
  );
};

/** Everything that was shared with someone, in four pages to swipe through. */
const SharedPage: React.FC<SharedPageProps> = ({ contact, myUid, start, newest, onShow, onClose }) => {
  const [index, setIndex] = useState(() => TABS.findIndex(({ kind }) => kind === start));
  const pagerRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLSpanElement>(null);
  const latest = useRef(index);
  latest.current = index;
  useBack(true, onClose);

  const place = (at: number) => markRef.current?.style.setProperty('--at', `${at}`);
  // Stays on the open tab when the size changes.
  useLayoutEffect(() => {
    const pager = pagerRef.current;
    if (!pager) return;
    const align = () => {
      pager.scrollTo({ left: latest.current * pager.clientWidth, behavior: 'instant' });
      place(latest.current);
    };
    align();
    const watcher = new ResizeObserver(align);
    watcher.observe(pager);
    return () => watcher.disconnect();
  }, []);
  useLayoutEffect(() => {
    [...(pagerRef.current?.children ?? [])].forEach((panel, i) => {
      (panel as HTMLElement).inert = i !== index;
    });
  }, [index]);

  return (
    <section aria-label={`Shared with ${contact.displayName}`} className="shared-page absolute inset-0 z-20 flex flex-col bg-surface">
      <header className="flex h-[var(--head)] shrink-0 items-center gap-1 px-1.5 pt-[env(safe-area-inset-top)]">
        <button type="button" onClick={onClose} className="icon-button" aria-label="Back">
          <ArrowLeft size={23} />
        </button>
        <h2 className="min-w-0 truncate text-[1.0625rem] font-semibold">{contact.displayName}</h2>
      </header>
      <nav aria-label="Shared" className="relative grid shrink-0 grid-cols-4 border-b border-line">
        {TABS.map(({ kind, label }, i) => (
          <button
            key={kind}
            type="button"
            onClick={() => pagerRef.current?.scrollTo({ left: i * pagerRef.current.clientWidth, behavior: motionOk() ? 'smooth' : 'auto' })}
            aria-current={i === index ? 'page' : undefined}
            className="h-11 text-[0.9375rem] font-medium text-muted transition-colors duration-200 hover:text-ink aria-[current]:text-link"
          >
            {label}
          </button>
        ))}
        <span ref={markRef} aria-hidden className="shared-mark" />
      </nav>
      <div
        ref={pagerRef}
        className="pager no-scrollbar min-h-0 flex-1"
        onScroll={(e) => {
          const pager = e.currentTarget;
          if (e.target !== pager || !pager.clientWidth) return;
          place(pager.scrollLeft / pager.clientWidth);
          setIndex(Math.round(pager.scrollLeft / pager.clientWidth));
        }}
      >
        {TABS.map(({ kind, none }) => (
          <Panel key={kind} kind={kind} none={none} contact={contact} myUid={myUid} newest={newest} onShow={onShow} />
        ))}
      </div>
    </section>
  );
};

export default SharedPage;
