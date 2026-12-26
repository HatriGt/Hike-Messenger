import React, { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Bell, MessageSquarePlus, Search, X } from 'lucide-react';
import { useBack } from '../hooks/useBack';
import { live } from '../services/live';
import type { User } from '../services/account';
import { followTimeline, refreshTimeline, timeline } from '../services/timeline';
import { motionOk } from '../utils';
import ActivityDialog from './ActivityDialog';
import Avatar from './Avatar';
import ChatList from './ChatList';
import Dock from './Dock';
import { ChatsIcon, HiMark, StickersIcon, TimelineIcon } from './Icons';
import StickerShop from './StickerShop';
import Timeline from './Timeline';

type Tab = 'timeline' | 'chats' | 'stickers';

interface HomeProps {
  me: User;
  /** Out of sight behind the profile, but still where it was. */
  hidden: boolean;
  selectedId: string | null;
  hasUnread: boolean;
  onSelect: (id: string, messageId?: string) => void;
  onNewChat: () => void;
  onOpenProfile: () => void;
}

const TABS = [
  { id: 'timeline', label: 'Timeline', Icon: TimelineIcon },
  { id: 'chats', label: 'Chats', Icon: ChatsIcon },
  { id: 'stickers', label: 'Stickers', Icon: StickersIcon },
] as const;

const Home: React.FC<HomeProps> = ({ me, hidden, selectedId, hasUnread, onSelect, onNewChat, onOpenProfile }) => {
  const [tab, setTab] = useState<Tab>('chats');
  const [searching, setSearching] = useState(false);
  const [search, setSearch] = useState('');
  const [showActivity, setShowActivity] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const pagerRef = useRef<HTMLDivElement>(null);
  /** The tab a tapped button is gliding to. Tabs passed on the way are ignored. */
  const target = useRef<number | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const index = TABS.findIndex(({ id }) => id === tab);
  const latest = useRef(index);
  latest.current = index;
  const connected = live.use((state) => state.connected);
  const news = timeline.use((state) => state.news);
  const activity = timeline.use((state) => state.activity);

  useEffect(() => followTimeline(me.id), [me.id]);
  // Catches up after every reconnect. Declared after the line above, which clears the old account's posts.
  useEffect(() => {
    if (connected) refreshTimeline().catch(() => undefined);
  }, [connected]);
  useEffect(() => {
    if (tab === 'timeline' && news) timeline.set({ news: false });
  }, [tab, news]);
  useEffect(() => {
    if (searching) searchRef.current?.focus();
  }, [searching]);

  const closeSearch = () => {
    setSearching(false);
    setSearch('');
  };
  const show = (next: number) => {
    if (next === index) return;
    setTab(TABS[next].id);
    closeSearch();
  };
  const open = (next: number) => {
    const pager = pagerRef.current;
    if (!pager) return;
    const behavior = motionOk() ? 'smooth' : 'auto';
    if (next === index) pager.children[next].scrollTo({ top: 0, behavior });
    else target.current = next;
    pager.scrollTo({ left: next * pager.clientWidth, behavior });
    show(next);
  };
  // Back returns to the chats first, and only then leaves the site.
  useBack(tab !== 'chats', () => open(1));
  useBack(searching, closeSearch);

  /** The mark over the open tab stays under the finger, and gets longer on its way to the next one. */
  const placeMark = (position: number) => {
    const at = Math.min(TABS.length - 1, Math.max(0, position));
    const longer = Math.sin(Math.PI * (at % 1)) * 0.15;
    navRef.current?.style.setProperty('--left', `${at - longer}`);
    navRef.current?.style.setProperty('--right', `${at + 1 + longer}`);
  };

  /** Sliding along the bar moves the pages. They don't snap until it is let go. */
  const dragFrom = useRef<number | null>(null);
  const drag = (tabs: number) => {
    const pager = pagerRef.current;
    if (!pager) return;
    dragFrom.current ??= pager.scrollLeft;
    target.current = null;
    pager.style.scrollSnapType = 'none';
    pager.scrollLeft = dragFrom.current + tabs * pager.clientWidth;
  };
  const drop = () => {
    const pager = pagerRef.current;
    dragFrom.current = null;
    if (!pager) return;
    const next = Math.round(pager.scrollLeft / pager.clientWidth);
    const snap = () => {
      clearTimeout(timer);
      pager.removeEventListener('scrollend', snap);
      if (dragFrom.current === null) pager.style.scrollSnapType = '';
    };
    const timer = setTimeout(snap, 700);
    pager.addEventListener('scrollend', snap);
    target.current = next;
    pager.scrollTo({ left: next * pager.clientWidth, behavior: motionOk() ? 'smooth' : 'auto' });
    show(next);
  };

  const handleSwipe = (e: React.UIEvent<HTMLDivElement>) => {
    const pager = e.currentTarget;
    // Lists inside the pager scroll too, and a hidden pager has no width.
    if (e.target !== pager || !pager.clientWidth) return;
    const position = pager.scrollLeft / pager.clientWidth;
    placeMark(position);
    if (target.current !== null) {
      if (Math.abs(position - target.current) > 0.02) return;
      target.current = null;
    }
    show(Math.round(position));
  };

  // Stays on the open tab when the size changes, or when the list comes back after a chat.
  useLayoutEffect(() => {
    const pager = pagerRef.current;
    if (!pager) return;
    const align = () => {
      target.current = null;
      pager.scrollTo({ left: latest.current * pager.clientWidth, behavior: 'instant' });
      placeMark(latest.current);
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
  const marked = [news, hasUnread, false];

  return (
    <section aria-label="Hike" className={`list-enter brand-sky relative h-full w-full shrink-0 flex-col md:w-[26rem] ${hidden ? 'hidden' : 'flex'}`}>
      <header className="flex min-h-[4.25rem] shrink-0 items-center gap-1 pl-5 pr-3 pt-[env(safe-area-inset-top)]">
        {searching ? (
          <>
            <input
              ref={searchRef}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && closeSearch()}
              placeholder={tab === 'chats' ? 'Search chats' : 'Search stickers'}
              aria-label={tab === 'chats' ? 'Search chats' : 'Search stickers'}
              className="field pop-in rounded-full border-transparent bg-surface py-2.5"
            />
            <button type="button" className="brand-button" onClick={closeSearch} aria-label="Close search">
              <X size={22} />
            </button>
          </>
        ) : (
          <>
            <HiMark className="h-7" />
            <h1 className="sr-only">{TABS.find(({ id }) => id === tab)?.label}</h1>
            <span className="flex-1" />
            {tab === 'timeline' ? (
              <button
                type="button"
                className="brand-button relative"
                onClick={() => {
                  setShowActivity(true);
                  timeline.set({ activity: false });
                }}
                aria-label={activity ? 'Activity, new' : 'Activity'}
                title="Activity"
              >
                <Bell size={22} />
                {activity && <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-[#ff3b5c] ring-2 ring-white" />}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="brand-button"
                  onClick={() => setSearching(true)}
                  aria-label={tab === 'chats' ? 'Search chats' : 'Search stickers'}
                  title={tab === 'chats' ? 'Search chats' : 'Search stickers'}
                >
                  <Search size={22} />
                </button>
                {tab === 'chats' && (
                  <button type="button" className="brand-button" onClick={onNewChat} aria-label="New chat" title="New chat">
                    <MessageSquarePlus size={22} />
                  </button>
                )}
              </>
            )}
            <button type="button" onClick={onOpenProfile} className="brand-button" aria-label="Your profile" title={me.displayName}>
              <span className="my-face flex rounded-full">
                <Avatar name={me.displayName} photoURL={me.photoURL} className="h-8 w-8 rounded-full text-xs ring-2 ring-white/80" />
              </span>
            </button>
          </>
        )}
      </header>

      <div className="relative min-h-0 flex-1 rounded-t-2xl bg-surface">
        <div
          ref={pagerRef}
          onScroll={handleSwipe}
          onPointerDown={() => (target.current = null)}
          onWheel={() => (target.current = null)}
          className="pager dock-room sheet-corners no-scrollbar h-full text-ink"
        >
          <div>
            <Timeline me={me} />
          </div>
          <div>
            <ChatList
              myUid={me.id}
              selectedId={selectedId}
              search={tab === 'chats' ? search : ''}
              onSelect={onSelect}
              onNewChat={onNewChat}
            />
          </div>
          <div>
            <StickerShop search={tab === 'stickers' ? search : ''} />
          </div>
        </div>
        <Dock ref={navRef} tabs={TABS} index={index} marked={marked} onOpen={open} onDrag={drag} onDrop={drop} />
      </div>

      {showActivity && <ActivityDialog onClose={() => setShowActivity(false)} />}
    </section>
  );
};

export default memo(Home);
