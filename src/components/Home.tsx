import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Bell, MessageSquarePlus, Search, Settings2, X } from 'lucide-react';
import { live } from '../services/live';
import type { User } from '../services/account';
import { followTimeline, refreshTimeline, timeline } from '../services/timeline';
import type { Conversation, Room } from '../types';
import { motionOk } from '../utils';
import ActivityDialog from './ActivityDialog';
import Avatar from './Avatar';
import ChatList from './ChatList';
import { ChatsIcon, HiMark, StickersIcon, TimelineIcon } from './Icons';
import StickerShop, { MyPacks } from './StickerShop';
import Timeline from './Timeline';

type Tab = 'timeline' | 'chats' | 'stickers';

interface HomeProps {
  me: User;
  conversations: Conversation[] | null;
  rooms: Record<string, Room>;
  selectedId: string | null;
  now: Date;
  unread: number;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onOpenProfile: () => void;
}

const TABS = [
  { id: 'timeline', label: 'Timeline', Icon: TimelineIcon },
  { id: 'chats', label: 'Chats', Icon: ChatsIcon },
  { id: 'stickers', label: 'Stickers', Icon: StickersIcon },
] as const;

const Home: React.FC<HomeProps> = ({ me, conversations, rooms, selectedId, now, unread, onSelect, onNewChat, onOpenProfile }) => {
  const [tab, setTab] = useState<Tab>('chats');
  const [searching, setSearching] = useState(false);
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState<'activity' | 'packs' | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const pagerRef = useRef<HTMLDivElement>(null);
  /** The tab a tapped button is gliding to. Tabs passed on the way are ignored. */
  const target = useRef<number | null>(null);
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
  const handleSwipe = (e: React.UIEvent<HTMLDivElement>) => {
    const pager = e.currentTarget;
    // Lists inside the pager scroll too, and a hidden pager has no width.
    if (e.target !== pager || !pager.clientWidth) return;
    const position = pager.scrollLeft / pager.clientWidth;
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
  const marked = { timeline: news, chats: unread > 0, stickers: false };

  return (
    <section aria-label="Hike" className="list-enter brand-sky relative flex h-full w-full shrink-0 flex-col md:w-[26rem]">
      <header className="flex h-[4.25rem] shrink-0 items-center gap-1 pl-5 pr-3">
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
                  setDialog('activity');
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
                {tab === 'chats' ? (
                  <button type="button" className="brand-button" onClick={onNewChat} aria-label="New chat" title="New chat">
                    <MessageSquarePlus size={22} />
                  </button>
                ) : (
                  <button type="button" className="brand-button" onClick={() => setDialog('packs')} aria-label="Your sticker packs" title="Your sticker packs">
                    <Settings2 size={22} />
                  </button>
                )}
              </>
            )}
            <button type="button" onClick={onOpenProfile} className="brand-button" aria-label="Your profile" title={me.displayName}>
              <Avatar name={me.displayName} photoURL={me.photoURL} className="h-8 w-8 rounded-full text-xs ring-2 ring-white/80" />
            </button>
          </>
        )}
      </header>

      <div
        ref={pagerRef}
        onScroll={handleSwipe}
        onPointerDown={() => (target.current = null)}
        onWheel={() => (target.current = null)}
        className="pager no-scrollbar min-h-0 flex-1 rounded-t-2xl bg-surface text-ink"
      >
        <div>
          <Timeline me={me} now={now} />
        </div>
        <div>
          <ChatList
            myUid={me.id}
            conversations={conversations}
            rooms={rooms}
            selectedId={selectedId}
            now={now}
            search={tab === 'chats' ? search : ''}
            onSelect={onSelect}
            onNewChat={onNewChat}
          />
        </div>
        <div>
          <StickerShop search={tab === 'stickers' ? search : ''} />
        </div>
      </div>

      <nav aria-label="Main" className="grid shrink-0 grid-cols-3 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] text-muted">
        {TABS.map(({ id, label, Icon }, i) => (
          <button
            key={id}
            type="button"
            onClick={() => open(i)}
            aria-current={tab === id ? 'page' : undefined}
            aria-label={marked[id] ? `${label}, new` : label}
            title={label}
            className="flex h-14 items-center justify-center transition duration-200 ease-out-expo hover:text-ink active:scale-90"
          >
            <span className="relative">
              <Icon active={tab === id} />
              {marked[id] && tab !== id && (
                <span className="pop-in absolute -right-1 -top-0.5 h-2.5 w-2.5 rounded-full bg-accent ring-2 ring-surface" />
              )}
            </span>
          </button>
        ))}
      </nav>

      {dialog === 'activity' && <ActivityDialog now={now} onClose={() => setDialog(null)} />}
      {dialog === 'packs' && <MyPacks onClose={() => setDialog(null)} />}
    </section>
  );
};

export default Home;
