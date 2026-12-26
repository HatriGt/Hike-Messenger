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
  onSelect: (id: string) => void;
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

  /** The pill behind the open tab stays under the finger, and stretches while it's between two tabs. */
  const placePill = (position: number) => {
    const style = navRef.current?.style;
    style?.setProperty('--at', `${position}`);
    style?.setProperty('--stretch', `${1 + 0.45 * Math.sin(Math.PI * Math.abs(position % 1))}`);
  };

  const handleSwipe = (e: React.UIEvent<HTMLDivElement>) => {
    const pager = e.currentTarget;
    // Lists inside the pager scroll too, and a hidden pager has no width.
    if (e.target !== pager || !pager.clientWidth) return;
    const position = pager.scrollLeft / pager.clientWidth;
    placePill(position);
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
      placePill(latest.current);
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
  const marked = { timeline: news, chats: hasUnread, stickers: false };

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

      <div className="dock-room relative min-h-0 flex-1 rounded-t-2xl bg-surface">
        <div
          ref={pagerRef}
          onScroll={handleSwipe}
          onPointerDown={() => (target.current = null)}
          onWheel={() => (target.current = null)}
          className="pager sheet-corners no-scrollbar h-full text-ink"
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
      </div>

      <nav ref={navRef} aria-label="Main" className="dock glass absolute left-1/2 grid w-[min(23rem,calc(100%-1.5rem))] -translate-x-1/2 grid-cols-3 rounded-full text-muted">
        <span aria-hidden className="tab-pill">
          <span />
        </span>
        {TABS.map(({ id, label, Icon }, i) => (
          <button
            key={id}
            type="button"
            onClick={() => open(i)}
            aria-current={tab === id ? 'page' : undefined}
            aria-label={marked[id] ? `${label}, new` : label}
            className="group relative flex h-16 flex-col items-center justify-center gap-1 text-[0.785rem] font-medium transition-colors duration-200 hover:text-ink aria-[current]:text-link"
          >
            <span className="relative transition-transform duration-300 ease-spring group-active:scale-[0.82]">
              <Icon active={tab === id} />
              {marked[id] && tab !== id && (
                <span className="pop-in absolute -right-1 -top-0.5 h-2.5 w-2.5 rounded-full bg-accent ring-2 ring-surface" />
              )}
            </span>
            {label}
          </button>
        ))}
      </nav>

      {showActivity && <ActivityDialog onClose={() => setShowActivity(false)} />}
    </section>
  );
};

export default memo(Home);
