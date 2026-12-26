import React, { useEffect, useRef, useState } from 'react';
import { Bell, MessageSquarePlus, Search, Settings2, X } from 'lucide-react';
import { live } from '../services/live';
import type { User } from '../services/account';
import { followTimeline, refreshTimeline, timeline } from '../services/timeline';
import type { Conversation, Room } from '../types';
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
  const scrollRef = useRef<HTMLDivElement>(null);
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
  const open = (next: Tab) => {
    if (next === tab) scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    setTab(next);
    closeSearch();
  };
  const marked = { timeline: news, chats: unread > 0, stickers: false };

  return (
    <section aria-label="Hike" className="list-enter brand-sky relative flex h-full w-full shrink-0 flex-col md:w-[25rem]">
      <header className="flex h-[4.75rem] shrink-0 items-center gap-1 pl-5 pr-3">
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
              <X size={24} />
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
                <Bell size={24} />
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
                  <Search size={24} />
                </button>
                {tab === 'chats' ? (
                  <button type="button" className="brand-button" onClick={onNewChat} aria-label="New chat" title="New chat">
                    <MessageSquarePlus size={24} />
                  </button>
                ) : (
                  <button type="button" className="brand-button" onClick={() => setDialog('packs')} aria-label="Your sticker packs" title="Your sticker packs">
                    <Settings2 size={24} />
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

      <div ref={scrollRef} key={tab} className="chat-enter min-h-0 flex-1 overflow-y-auto overflow-x-hidden rounded-t-2xl bg-surface text-ink">
        {tab === 'chats' ? (
          <ChatList
            myUid={me.id}
            conversations={conversations}
            rooms={rooms}
            selectedId={selectedId}
            now={now}
            search={search}
            onSelect={onSelect}
            onNewChat={onNewChat}
          />
        ) : tab === 'timeline' ? (
          <Timeline me={me} now={now} />
        ) : (
          <StickerShop search={search} />
        )}
      </div>

      <nav aria-label="Main" className="grid shrink-0 grid-cols-3 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] text-muted">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => open(id)}
            aria-current={tab === id ? 'page' : undefined}
            aria-label={marked[id] ? `${label}, new` : label}
            title={label}
            className="flex h-[3.75rem] items-center justify-center transition duration-200 ease-out-expo hover:text-ink active:scale-90"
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
