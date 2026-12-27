import { api, ApiError } from './api';

export const isGroupId = (id: string) => id.startsWith('g-');
const path = (id: string) => `/groups/${encodeURIComponent(id)}`;

/** Makes a group and answers with its id. */
export async function createGroup(name: string, members: string[]) {
  const id = `g-${crypto.randomUUID()}`;
  await api('POST', '/groups', { id, name, members });
  return id;
}
export const renameGroup = (id: string, name: string) => api('PATCH', path(id), { name });
/** Takes a JPEG as base64. Empty takes the picture away. */
export const setGroupPicture = (id: string, photo: string) => api('PATCH', path(id), { photo }, 60_000);
export const addMembers = (id: string, members: string[]) => api('POST', `${path(id)}/members`, { members });
/** Takes someone out, or leaves when it is me. */
export const removeMember = (id: string, person: string) => api('DELETE', `${path(id)}/members/${encodeURIComponent(person)}`);
export const setAdmin = (id: string, person: string, admin: boolean) => api('PUT', `${path(id)}/admins/${encodeURIComponent(person)}`, { admin });

const REASONS: Record<string, string> = {
  'group-full': 'A group can have up to 100 people.',
  'not-admin': 'Only an admin can do that.',
  offline: 'Can’t reach Hike. Check your connection and try again.',
  'too-many-requests': 'That’s a lot of changes. Wait a few minutes, then try again.',
};
export const groupError = (error: unknown) => (error instanceof ApiError && REASONS[error.code]) || 'That didn’t work. Try again.';
