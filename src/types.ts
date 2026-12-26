/** Someone you chat with. */
export interface Contact {
  id: string;
  displayName: string;
  username: string;
  photoURL: string;
  lastSeen: Date | null;
}

export interface Message {
  id: string;
  /** The server's order. */
  seq: number;
  text: string;
  createdAt: Date;
  uid: string;
  displayName: string;
  recipientUid: string;
  participants: string[];
  delivered: boolean;
  read: boolean;
  /** Written locally but not confirmed by the server yet. */
  pending: boolean;
}

export type ThemeName = 'sky' | 'mint' | 'sunset' | 'grape';

/** Shared per-chat state: typing, reactions and theme. */
export interface Room {
  typing: Record<string, number>;
  reactions: Record<string, Record<string, string>>;
  theme: ThemeName;
}

export interface Conversation {
  contact: Contact;
  last: Message | null;
  unread: number;
}

type Author = Pick<Contact, 'id' | 'displayName' | 'photoURL'>;

export interface Post {
  id: string;
  seq: number;
  story: boolean;
  text: string;
  photo: boolean;
  at: Date;
  author: Author;
  likes: number;
  liked: boolean;
  comments: number;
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
