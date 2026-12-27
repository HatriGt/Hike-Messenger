import { api } from './api';
import { toMessage, type WireMessage } from './live';

export type SharedKind = 'media' | 'files' | 'links' | 'places';
export type SharedCounts = Record<SharedKind, number>;

const path = (contactId: string) => `/chats/${encodeURIComponent(contactId)}/shared`;

export const countShared = (contactId: string) => api<SharedCounts>('GET', `${path(contactId)}/counts`);

/** One page of what was shared in a chat, newest first. */
export async function listShared(contactId: string, kind: SharedKind, before?: number) {
  const page = await api<{ messages: WireMessage[]; hasOlder: boolean }>('GET', `${path(contactId)}?kind=${kind}${before ? `&before=${before}` : ''}`);
  return { messages: page.messages.map(toMessage), hasOlder: page.hasOlder };
}
