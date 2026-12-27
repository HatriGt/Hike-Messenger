import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useBack } from '../hooks/useBack';
import { useDarkTop } from '../hooks/useDarkTop';
import { isApp } from '../phone/is';
import { useConnection, useOnline } from '../hooks/useLive';
import { useDarkMode, useMuted } from '../hooks/usePreferences';
import type { User } from '../services/account';
import { movePage, onPhone } from '../motion';
import { contactIn, firstNameOf, totalUnread } from '../services/chat';
import { live } from '../services/live';
import { play, setSoundsOff } from '../services/sounds';
import { push, syncPush } from '../services/push';
import type { Message } from '../types';
import { previewText } from '../utils';
import CallScreen from './CallScreen';
import ChatWindow from './ChatWindow';
import FindPeople from './FindPeople';
import { NewGroup } from './GroupDialogs';
import Home from './Home';
import ProfilePage from './ProfilePage';
import Sticker from './Sticker';
import UsernameDialog from './UsernameDialog';

/** Rings, and shows a notification while the app is in the background. */
function useAlerts(uid: string, muted: boolean, openChat: string | null, onOpen: (id: string) => void) {
  return useCallback(
    (message: Message, contactId: string) => {
      const hidden = document.visibilityState !== 'visible';
      const chat = live.get().chats?.[contactId];
      if (muted || chat?.muted || chat?.archived) return;
      // In the background the phone rings with its notification. Ringing here as well would double it.
      const phoneRings = isApp && hidden && push.get().permission === 'granted';
      // A message in the chat you're looking at only needs a soft sound.
      if (!phoneRings) play(message.kind === 'nudge' ? 'nudge' : !hidden && contactId === openChat ? 'received' : 'alert');
      if (isApp) {
        const { name, body } = { name: contactIn(live.get(), contactId).displayName, body: `${chat?.group ? `${firstNameOf(message.uid)}: ` : ''}${previewText(message, uid)}` };
        if (phoneRings && !push.get().on) import('../phone/notes').then(({ showNote }) => showNote(contactId, name, body)).catch((error) => console.warn('No notification:', error));
        return;
      }
      // The service worker shows one when it can.
      if (!hidden || push.get().on || !('Notification' in window) || Notification.permission !== 'granted') return;
      try {
        const notification = new Notification(contactIn(live.get(), contactId).displayName, {
          body: `${chat?.group ? `${firstNameOf(message.uid)}: ` : ''}${previewText(message, uid)}`,
          icon: '/HikeLogo192x192.png',
          tag: contactId,
        });
        notification.onclick = () => {
          window.focus();
          onOpen(contactId);
          notification.close();
        };
      } catch {
        // Android only allows notifications from a service worker.
      }
    },
    [muted, openChat, uid, onOpen]
  );
}

interface ChatLayoutProps {
  user: User;
  /** The chat of a notification that opened the app. */
  startWith: string | null;
}

const ChatLayout: React.FC<ChatLayoutProps> = ({ user, startWith }) => {
  const uid = user.id;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = useRef(selectedId);
  selected.current = selectedId;
  /** On a phone the chat slides over the list. On a computer they sit side by side. */
  const [start, setStart] = useState<{ id: string } | null>(null);
  const openChat = useCallback((id: string, messageId?: string) => {
    setStart(messageId ? { id: messageId } : null);
    if (onPhone() && !selected.current) movePage('push', () => setSelectedId(id), id);
    else setSelectedId(id);
  }, []);
  /** From a notification the chat is simply there. The movement would wait for seconds while the notifications still cover the page. */
  const showChat = useCallback((id: string) => {
    setStart(null);
    setSelectedId(id);
  }, []);
  const [dialog, setDialog] = useState<'people' | 'group' | null>(null);
  const [showProfile, setShowProfile] = useState(false);
  const [dark, toggleDark] = useDarkMode();
  const [muted, toggleMuted] = useMuted();
  useEffect(() => {
    setSoundsOff(muted);
    syncPush(!muted);
  }, [muted]);
  const toggleSound = () => {
    toggleMuted();
    if (!muted) return;
    // Lets you hear what you switched on.
    setSoundsOff(false);
    play('alert');
  };
  const online = useOnline();
  useConnection(uid, useAlerts(uid, muted, selectedId, openChat));

  const ready = live.use((state) => !!state.chats);
  const unread = live.use((state) => totalUnread(state.chats));
  const contact = live.use((state) => (selectedId ? contactIn(state, selectedId) : null));
  useEffect(() => {
    document.title = unread ? `(${unread}) Hike Messenger` : 'Hike Messenger';
    return () => {
      document.title = 'Hike Messenger';
    };
  }, [unread]);

  useEffect(() => {
    const badge = navigator as Navigator & { setAppBadge?: (count: number) => Promise<void> };
    badge.setAppBadge?.(unread).catch(() => undefined);
  }, [unread]);

  // A tapped notification opens its chat, in this window or a new one.
  const known = useCallback((id: string | null) => (id && live.get().chats?.[id] ? id : null), []);
  const wanted = useRef(startWith);
  useEffect(() => {
    const id = ready ? known(wanted.current) : null;
    if (ready) wanted.current = null;
    if (id) showChat(id);
  }, [ready, known, showChat]);
  useEffect(() => {
    const listen = ({ data }: MessageEvent) => {
      const id = known(data?.openChat);
      if (id) showChat(id);
    };
    navigator.serviceWorker?.addEventListener('message', listen);
    return () => navigator.serviceWorker?.removeEventListener('message', listen);
  }, [known, showChat]);

  useEffect(() => {
    if (!isApp || !ready) return;
    let stop = () => {};
    let over = false;
    import('../phone/notes').then(({ tapped }) => {
      const open = () => {
        const id = known(tapped.get().chat);
        if (!id) return;
        tapped.set({ chat: null });
        showChat(id);
      };
      if (over) return;
      stop = tapped.subscribe(open);
      open();
    });
    return () => {
      over = true;
      stop();
    };
  }, [ready, known, showChat]);

  const closeChat = useCallback(() => {
    const id = selected.current;
    if (onPhone() && id) movePage('pop', () => setSelectedId(null), id);
    else setSelectedId(null);
  }, []);
  useBack(!!selectedId, closeChat);
  useDarkTop(!selectedId);
  // A group I'm no longer in closes.
  const here = live.use((state) => !!selectedId && !!state.chats?.[selectedId]);
  const wasHere = useRef<string | null>(null);
  useEffect(() => {
    if (here) wasHere.current = selectedId;
    else if (selectedId && ready && wasHere.current === selectedId) closeChat();
  }, [here, ready, selectedId, closeChat]);
  const openPeople = useCallback(() => setDialog('people'), []);
  const openProfile = useCallback(() => movePage('face', () => setShowProfile(true)), []);
  const closeProfile = useCallback(() => movePage('face', () => setShowProfile(false)), []);
  const closeDialog = useCallback(() => setDialog(null), []);

  return (
    <div className="app-frame md:p-5">
      <div className="flex h-full w-full max-w-[92rem] flex-col overflow-hidden bg-surface shadow-lift md:rounded-3xl md:ring-1 md:ring-black/5 md:dark:ring-white/10">
        {!ready && !online && (
          <p role="alert" className="border-b border-line px-5 py-2 text-center text-sm font-medium text-danger">
            Can’t reach Hike. Trying again…
          </p>
        )}

        <main className="flex min-h-0 flex-1">
          <div className={selectedId ? 'hidden md:contents' : 'contents'}>
            {showProfile && (
              <ProfilePage me={user} dark={dark} muted={muted} onToggleDark={toggleDark} onToggleMuted={toggleSound} onClose={closeProfile} onOpenChat={openChat} />
            )}
            <Home hidden={showProfile} me={user} selectedId={selectedId} hasUnread={unread > 0} onSelect={openChat} onNewChat={openPeople} onOpenProfile={openProfile} />
          </div>
          {contact ? (
            <ChatWindow key={contact.id} myUid={uid} contact={contact} online={online} dark={dark} start={start} onOpenChat={openChat} onBack={closeChat} />
          ) : (
            <div className="doodles relative hidden flex-1 flex-col items-center justify-center gap-3 bg-canvas p-6 text-center text-lg text-muted md:flex">
              <Sticker id="hiballoon" play className="relative h-44 w-44" />
              <p className="relative rounded-full bg-surface px-5 py-2 text-base shadow-card">Pick a chat to start talking</p>
            </div>
          )}
        </main>
      </div>

      {dialog === 'people' && (
        <FindPeople
          myUsername={user.username}
          onClose={closeDialog}
          onSelect={(person) => {
            live.set({ found: { ...live.get().found, [person.id]: person } });
            openChat(person.id);
            setDialog(null);
          }}
          onNewGroup={() => setDialog('group')}
        />
      )}
      {dialog === 'group' && (
        <NewGroup
          onClose={closeDialog}
          onDone={(id) => {
            openChat(id);
            setDialog(null);
          }}
        />
      )}
      {user.pickUsername && !dialog && <UsernameDialog me={user} />}
      <CallScreen />
    </div>
  );
};

export default ChatLayout;
