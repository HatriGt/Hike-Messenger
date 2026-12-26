import type { ThemeName } from './themes';

/** Someone you chat with. */
export interface Contact {
  id: string;
  displayName: string;
  username: string;
  photoURL: string;
  /** A few words about themselves. */
  about: string;
  lastSeen: Date | null;
}

/** Someone in a group, and how far they have got in it. */
export interface Member {
  id: string;
  admin: boolean;
  delivered: number;
  read: number;
}

export interface Group {
  name: string;
  photoURL: string;
  members: Member[];
}

export type MessageKind = 'text' | 'sticker' | 'nudge' | 'gif' | 'photo' | 'video' | 'file' | 'voice' | 'location' | 'system' | 'deleted';

/** A photo, video or document. Its bytes are loaded when needed. */
export interface SentFile {
  id: string;
  name: string;
  size: number;
  width: number | null;
  height: number | null;
  seconds: number | null;
}

/** A message that another one answers. */
export interface Reply {
  id: string;
  uid: string;
  kind: MessageKind;
  text: string;
  file: SentFile | null;
}

export interface Message {
  id: string;
  /** The server's order. */
  seq: number;
  kind: MessageKind;
  /** The words, a sticker's id, or a GIF's address and size, "latitude,longitude", a file's caption, a voice's loudness, or what happened in a group. Empty for a nudge. */
  text: string;
  file: SentFile | null;
  createdAt: Date;
  edited: boolean;
  forwarded: boolean;
  uid: string;
  /** Emoji by person. */
  reactions: Record<string, string>;
  reply: Reply | null;
  /** Written locally but not confirmed by the server yet. */
  pending: boolean;
}

/** One conversation. Everything up to a `seq` position counts as delivered or read. */
export interface Chat {
  /** The newest messages, oldest first. */
  messages: Message[];
  hasOlder: boolean;
  theme: ThemeName;
  /** What I chose for this chat. The other person isn't told. */
  muted: boolean;
  blocked: boolean;
  /** When it was pinned. */
  pinned: string | null;
  archived: boolean;
  /** Marked as unread by hand. */
  flagged: boolean;
  /** Null for a chat with one person. */
  group: Group | null;
  myRead: number;
  /** How far my messages have got. In a group, with everyone. */
  delivered: number;
  read: number;
  /** When someone last typed something, and who. */
  typingAt: number;
  typingBy: string;
}

export type Status = 'pending' | 'sent' | 'delivered' | 'read';

/** What each person can change about a chat, just for themselves. */
export type ChatSettings = Pick<Chat, 'muted' | 'blocked' | 'archived' | 'flagged'> & { pinned: boolean };

export type Author = Pick<Contact, 'id' | 'displayName' | 'photoURL'>;

export type StoryStyle = 'sky' | 'candy' | 'sunset' | 'mint' | 'night' | 'gold';

export interface Post {
  id: string;
  seq: number;
  story: boolean;
  text: string;
  /** The background of a story made of words. */
  style: StoryStyle | '';
  photo: boolean;
  at: Date;
  author: Author;
  likes: number;
  liked: boolean;
  comments: number;
  /** For stories: whether I have seen it, and how many people have seen mine. */
  seen: boolean;
  views: number;
}

export interface Comment {
  id: string;
  text: string;
  at: Date;
  author: Author;
}

export interface Activity {
  kind: 'like' | 'comment';
  /** The comment. Empty for a like. */
  text: string;
  at: Date;
  postId: string;
  postText: string;
  author: Author;
}
