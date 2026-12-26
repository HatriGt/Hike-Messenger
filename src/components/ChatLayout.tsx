import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useBack } from '../hooks/useBack';
import { useConnection, useOnline } from '../hooks/useLive';
import { useDarkMode, useMuted } from '../hooks/usePreferences';
import type { User } from '../services/account';
import { movePage, onPhone } from '../motion';
import { contactIn, totalUnread } from '../services/chat';
import { live } from '../services/live';
import { play, setSoundsOff } from '../services/sounds';
import type { Message } from '../types';
import { previewText } from '../utils';
import ChatWindow from './ChatWindow';
import FindPeople from './FindPeople';
import Home from './Home';
import ProfilePage from './ProfilePage';
import Sticker from './Sticker';
import UsernameDialog from './UsernameDialog';

/** Rings, and shows a notification while the app is in the background. */
function useAlerts(uid: string, muted: boolean, openChat: string | null, onOpen: (id: string) => void) {
  return useCallback(
    (message: Message) => {
      const hidden = document.visibilityState !== 'visible';
      if (muted || live.get().chats?.[message.uid]?.muted) return;
      // A message in the chat you're looking at only needs a soft sound.
      play(message.kind === 'nudge' ? 'nudge' : !hidden && message.uid === openChat ? 'received' : 'alert');
      if (!hidden || !('Notification' in window) || Notification.permission !== 'granted') return;
      try {
        const notification = new Notification(contactIn(live.get(), message.uid).displayName, {
          body: previewText(message, uid),
          icon: '/HikeLogo192x192.png',
          tag: message.uid,
        });
        notification.onclick = () => {
          window.focus();
          onOpen(message.uid);
          notification.close();
        };
      } catch {
        // Android only allows notifications from a service worker.
      }
    },
    [muted, openChat, uid, onOpen]
  );
}

const ChatLayout: React.FC<{ user: User }> = ({ user }) => {
  const uid = user.id;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = useRef(selectedId);
  selected.current = selectedId;
  /** On a phone the chat slides over the list. On a computer they sit side by side. */
  const openChat = useCallback((id: string) => {
    if (onPhone() && !selected.current) movePage('push', () => setSelectedId(id), id);
    else setSelectedId(id);
  }, []);
  const [dialog, setDialog] = useState<'people' | null>(null);
  const [showProfile, setShowProfile] = useState(false);
  const [dark, toggleDark] = useDarkMode();
  const [muted, toggleMuted] = useMuted();
  useEffect(() => setSoundsOff(muted), [muted]);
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

  const closeChat = useCallback(() => {
    const id = selected.current;
    if (onPhone() && id) movePage('pop', () => setSelectedId(null), id);
    else setSelectedId(null);
  }, []);
  useBack(!!selectedId, closeChat);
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
              <ProfilePage me={user} dark={dark} muted={muted} onToggleDark={toggleDark} onToggleMuted={toggleSound} onClose={closeProfile} />
            )}
            <Home hidden={showProfile} me={user} selectedId={selectedId} hasUnread={unread > 0} onSelect={openChat} onNewChat={openPeople} onOpenProfile={openProfile} />
          </div>
          {contact ? (
            <ChatWindow key={contact.id} myUid={uid} contact={contact} online={online} dark={dark} onBack={closeChat} />
          ) : (
            <div className="doodles relative hidden flex-1 flex-col items-center justify-center gap-3 bg-canvas p-6 text-center text-lg text-muted md:flex">
              <Sticker id="hi" play className="relative h-44 w-44" />
              <p className="relative rounded-full bg-surface px-5 py-2 text-base shadow-card">Pick a chat to start talking</p>
            </div>
          )}
        </main>
      </div>

      {dialog === 'people' && (
        <FindPeople
          myId={uid}
          myUsername={user.username}
          onClose={closeDialog}
          onSelect={(person) => {
            live.set({ found: { ...live.get().found, [person.id]: person } });
            openChat(person.id);
            setDialog(null);
          }}
        />
      )}
      {user.pickUsername && !dialog && <UsernameDialog me={user} />}
    </div>
  );
};

export default ChatLayout;
