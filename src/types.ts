export interface Contact {
  id: string;
  displayName: string;
  photoURL: string;
  email: string;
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
