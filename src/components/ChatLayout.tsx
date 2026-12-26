import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import notificationSound from '../media/tones/NotificationTone.mp3';
import { useLive, useOnline } from '../hooks/useLive';
import { useDarkMode, useMuted, useNow } from '../hooks/usePreferences';
import type { User } from '../services/account';
import { EMPTY_ROOM, loadOlder } from '../services/live';
import type { Contact, Conversation, Message } from '../types';
import { NUDGE, previewText, roomIdFor } from '../utils';
import ChatWindow from './ChatWindow';
import FindPeople from './FindPeople';
import Home from './Home';
import ProfileDialog from './ProfileDialog';
import Sticker from './Sticker';

const NO_MESSAGES: Message[] = [];

const ChatLayout: React.FC<{ user: User }> = ({ user }) => {
  const uid = user.id;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showNewChat, setShowNewChat] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  /** People found by searching, until a first message makes them contacts. */
  const [found, setFound] = useState<Contact[]>([]);
  const [lastNudge, setLastNudge] = useState<Message | null>(null);
  const [dark, toggleDark] = useDarkMode();
  const [muted, toggleMuted] = useMuted();
  const now = useNow();
  const sound = useRef<HTMLAudioElement | null>(null);

  const handleIncoming = useCallback(
    (message: Message) => {
      const hidden = document.visibilityState !== 'visible';
      if (message.text === NUDGE) setLastNudge(message);
      if (muted || (!hidden && message.uid === selectedId)) return;
      sound.current ??= new Audio(notificationSound);
      sound.current.currentTime = 0;
      // Browsers block sound until the user has interacted with the page.
      sound.current.play().catch(() => undefined);
      if (hidden && 'Notification' in window && Notification.permission === 'granted') {
        try {
          const notification = new Notification(message.displayName || 'Hike', {
            body: previewText(message, uid),
            icon: '/HikeLogo192x192.png',
            tag: message.uid,
          });
          notification.onclick = () => {
            window.focus();
            setSelectedId(message.uid);
            notification.close();
          };
        } catch {
          // Android only allows notifications from a service worker.
        }
      }
    },
    [muted, selectedId, uid]
  );

  const { contacts, messages, hasOlder, rooms } = useLive(uid, handleIncoming);
  const online = useOnline();

  const byContact = useMemo(() => {
    const groups = new Map<string, Message[]>();
    messages?.forEach((message) => {
      const other = message.participants.find((id) => id !== uid);
      if (!other) return;
      const group = groups.get(other);
      if (group) group.push(message);
      else groups.set(other, [message]);
    });
    return groups;
  }, [messages, uid]);

  const people = useMemo(() => new Map([...found, ...(contacts ?? [])].map((c) => [c.id, c])), [found, contacts]);

  const findContact = useCallback(
    (id: string): Contact =>
      people.get(id) ?? {
        id,
        displayName: byContact.get(id)?.find((m) => m.uid === id)?.displayName || 'Hike user',
        username: '',
        photoURL: '',
        lastSeen: null,
      },
    [people, byContact]
  );

  const conversations = useMemo<Conversation[] | null>(() => {
    if (!messages || !contacts) return null;
    const ids = new Set(byContact.keys());
    if (selectedId) ids.add(selectedId);
    return [...ids]
      .map((id) => {
        const list = byContact.get(id) ?? NO_MESSAGES;
        return {
          contact: findContact(id),
          last: list[list.length - 1] ?? null,
          unread: list.filter((m) => m.recipientUid === uid && !m.read).length,
        };
      })
      .sort((a, b) => (b.last?.createdAt.getTime() ?? Infinity) - (a.last?.createdAt.getTime() ?? Infinity));
  }, [messages, contacts, byContact, selectedId, findContact, uid]);

  const unread = conversations?.reduce((sum, c) => sum + c.unread, 0) ?? 0;
  useEffect(() => {
    document.title = unread ? `(${unread}) Hike Messenger` : 'Hike Messenger';
    return () => {
      document.title = 'Hike Messenger';
    };
  }, [unread]);

  const me: User = { ...user, ...people.get(uid) };

  return (
    <div className="flex h-dvh items-center justify-center md:p-6">
      <div className="flex h-full w-full max-w-[92rem] flex-col overflow-hidden bg-surface shadow-lift md:rounded-3xl">
        {!messages && !online && (
          <p role="alert" className="border-b border-line px-5 py-2 text-center text-sm font-medium text-danger">
            Can’t reach Hike. Trying again…
          </p>
        )}

        <main className="flex min-h-0 flex-1">
          <div className={selectedId ? 'hidden md:contents' : 'contents'}>
            <Home
              me={me}
              conversations={conversations}
              rooms={rooms}
              selectedId={selectedId}
              now={now}
              unread={unread}
              onSelect={setSelectedId}
              onNewChat={() => setShowNewChat(true)}
              onOpenProfile={() => setShowProfile(true)}
            />
          </div>
          {selectedId ? (
            <ChatWindow
              key={selectedId}
              myUid={uid}
              contact={findContact(selectedId)}
              messages={byContact.get(selectedId) ?? NO_MESSAGES}
              room={rooms[roomIdFor(uid, selectedId)] ?? EMPTY_ROOM}
              online={online}
              hasOlder={hasOlder}
              onLoadOlder={loadOlder}
              onBack={() => setSelectedId(null)}
              now={now}
              dark={dark}
              nudgeId={lastNudge?.uid === selectedId ? lastNudge.id : null}
            />
          ) : (
            <div className="chat-theme chat-canvas doodles relative hidden flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-lg text-muted md:flex">
              <Sticker id="hi" play className="relative h-44 w-44" />
              <p className="relative rounded-full bg-surface px-5 py-2 text-base shadow-card">Select a chat to start messaging</p>
            </div>
          )}
        </main>
      </div>

      {showNewChat && (
        <FindPeople
          myUsername={me.username}
          contacts={(contacts ?? []).filter((c) => c.id !== uid)}
          now={now}
          onClose={() => setShowNewChat(false)}
          onSelect={(contact) => {
            setFound([...found.filter((c) => c.id !== contact.id), contact]);
            setSelectedId(contact.id);
            setShowNewChat(false);
          }}
        />
      )}
      {showProfile && (
        <ProfileDialog
          me={me}
          dark={dark}
          muted={muted}
          onToggleDark={toggleDark}
          onToggleMuted={toggleMuted}
          onClose={() => setShowProfile(false)}
        />
      )}
    </div>
  );
};

export default ChatLayout;
