import { createReadStream } from 'node:fs';
import { mkdir, open, rm } from 'node:fs/promises';
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import { fail, type Context } from './app.ts';
import type { Db } from './db.ts';
import { FOREVER, readJpeg } from './media.ts';

export const FILE_KINDS = ['photo', 'video', 'file', 'voice'] as const;
type FileKind = (typeof FILE_KINDS)[number];

const MB = 1024 * 1024;
const MAX_FILE = 100 * MB;
const MAX_PREVIEW = 200 * 1024;
/** Everything one person has sent, together. */
const MAX_EACH = 3 * 1024 * MB;
/** Files travel in pieces, so a dropped connection only costs the last one. */
const PIECE = MB;

/** Only these may play inside the app. Everything else is a download. */
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const VOICE_TYPES = ['audio/mp4', 'audio/webm', 'audio/ogg'];
const startsRight: Record<FileKind, (start: Buffer) => boolean> = {
  photo: (start) => start.toString('hex', 0, 3) === 'ffd8ff',
  video: (start) => start.toString('latin1', 4, 8) === 'ftyp' || start.toString('hex', 0, 4) === '1a45dfa3',
  voice: (start) => start.toString('latin1', 4, 8) === 'ftyp' || start.toString('hex', 0, 4) === '1a45dfa3' || start.toString('latin1', 0, 4) === 'OggS',
  file: () => true,
};

interface FileRow {
  id: string;
  owner_id: string;
  kind: FileKind;
  name: string;
  type: string;
  size: number;
  received: number;
}

/** File f is only for person $2 if they sent it, or if it was sent to them. */
export const CAN_OPEN = `f.received = f.size and (f.owner_id = $2 or exists (
  select 1 from messages m join chat_members c on c.chat_id = m.chat_id and c.left_at is null and m.seq > c.cleared_seq
  where m.file_id = f.id and c.user_id = $2
))`;

const UUID = { type: 'string', pattern: '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' };
const params = { type: 'object', properties: { id: UUID } };

/** Files that were uploaded but never sent. */
export async function removeUnsent(db: Db, folder: string) {
  const { rows } = await db.query<{ id: string }>(
    `delete from files f where created_at < now() - interval '1 day' and not exists (select 1 from messages where file_id = f.id) returning id`
  );
  await Promise.all(rows.map(({ id }) => rm(join(folder, id), { force: true })));
}

/** Reads "bytes=0-99". Null when there is nothing there to send. */
export function readRange(header: string, size: number) {
  const parts = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!parts || (!parts[1] && !parts[2])) return { start: 0, end: size - 1, whole: true };
  const start = parts[1] ? Number(parts[1]) : Math.max(0, size - Number(parts[2]));
  const end = parts[1] && parts[2] ? Math.min(size - 1, Number(parts[2])) : size - 1;
  return start <= end ? { start, end, whole: false } : null;
}

export async function fileRoutes(app: FastifyInstance, { db, config, requireUser }: Context) {
  await mkdir(config.filesDir, { recursive: true });
  const pathOf = (id: string) => join(config.filesDir, id);
  app.addHook('preHandler', requireUser);
  app.addContentTypeParser('application/octet-stream', { parseAs: 'buffer', bodyLimit: PIECE }, (_request, body, done) => done(null, body));

  /** Announces a file. The app picks its id, so asking twice is harmless. */
  app.post<{
    Body: { id: string; kind: FileKind; name: string; type: string; size: number; width?: number; height?: number; seconds?: number; preview?: string };
  }>(
    '/api/files',
    {
      bodyLimit: 512 * 1024,
      schema: {
        body: {
          type: 'object',
          required: ['id', 'kind', 'name', 'type', 'size'],
          properties: {
            id: UUID,
            kind: { enum: FILE_KINDS },
            name: { type: 'string', minLength: 1, maxLength: 255 },
            type: { type: 'string', maxLength: 127 },
            size: { type: 'integer', minimum: 1 },
            width: { type: 'integer', minimum: 1, maximum: 20_000 },
            height: { type: 'integer', minimum: 1, maximum: 20_000 },
            seconds: { type: 'integer', minimum: 0, maximum: 1_000_000 },
            preview: { type: 'string' },
          },
        },
      },
      config: { rateLimit: { max: 200, timeWindow: '1 hour', hook: 'preHandler', keyGenerator: (r) => `file:${r.user.id}` } },
    },
    async (request, reply) => {
      const { id, kind, size, width = null, height = null, seconds = null } = request.body;
      const me = request.user.id;
      if (size > MAX_FILE) return fail(reply, 400, 'file-too-big');
      const preview = request.body.preview ? readJpeg(request.body.preview, MAX_PREVIEW) : null;
      const type = kind === 'photo' ? 'image/jpeg' : request.body.type;
      if ((kind === 'photo' || kind === 'video') && (!preview || !width || !height)) return fail(reply, 400, 'invalid');
      if (kind === 'voice' && (!VOICE_TYPES.includes(type) || !seconds)) return fail(reply, 400, 'invalid');
      if (kind === 'video' && !VIDEO_TYPES.includes(type)) return fail(reply, 400, 'invalid');
      const { rows: used } = await db.query<{ total: string }>('select coalesce(sum(size), 0) as total from files where owner_id = $1 and id <> $2', [me, id]);
      if (Number(used[0].total) + size > MAX_EACH) return fail(reply, 400, 'files-full');
      // Control characters, and the ones that turn text around to hide what a name ends with.
      const name = request.body.name.replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069/\\]/gu, '').trim() || 'File';
      await db.query(
        `insert into files (id, owner_id, kind, name, type, size, width, height, seconds, preview)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) on conflict do nothing`,
        [id, me, kind, name, type, size, width, height, seconds, preview]
      );
      const { rows } = await db.query<FileRow>('select * from files where id = $1 and owner_id = $2 and size = $3', [id, me, size]);
      if (!rows[0]) return fail(reply, 409, 'invalid');
      return { received: rows[0].received };
    }
  );

  /** One piece of a file. The answer says where the next one starts. */
  app.put<{ Params: { id: string }; Querystring: { at: number }; Body: Buffer }>(
    '/api/files/:id',
    {
      bodyLimit: PIECE,
      schema: { params, querystring: { type: 'object', required: ['at'], properties: { at: { type: 'integer', minimum: 0 } } } },
    },
    async (request, reply) => {
      const { id } = request.params;
      const { at } = request.query;
      const { rows } = await db.query<FileRow>('select * from files where id = $1 and owner_id = $2', [id, request.user.id]);
      const file = rows[0];
      if (!file) return fail(reply, 404, 'not-found');
      const piece = request.body;
      // It has this already, or something before it is missing.
      if (at !== file.received) return { received: file.received };
      if (!Buffer.isBuffer(piece) || !piece.length || at + piece.length > file.size) return fail(reply, 400, 'invalid');
      if (at === 0 && !startsRight[file.kind](piece)) return fail(reply, 400, 'bad-file');
      const disk = await open(pathOf(id), at === 0 ? 'w' : 'r+');
      try {
        await disk.write(piece, 0, piece.length, at);
      } finally {
        await disk.close();
      }
      // If the same piece came in twice at once, only one of them counts.
      await db.query('update files set received = $3 where id = $1 and received = $2', [id, at, at + piece.length]);
      return { received: at + piece.length };
    }
  );

  const findFile = async (id: string, me: string) => {
    const { rows } = await db.query<FileRow & { preview: Buffer | null }>(
      `select f.* from files f where f.id = $1 and ${CAN_OPEN}`,
      [id, me]
    );
    return rows[0];
  };

  app.get<{ Params: { id: string } }>('/api/files/:id/preview', { schema: { params }, config: { media: true } }, async (request, reply) => {
    const file = await findFile(request.params.id, request.user.id);
    if (!file?.preview) return fail(reply, 404, 'not-found');
    return reply.headers({ 'content-type': 'image/jpeg', 'cache-control': FOREVER }).send(file.preview);
  });

  app.get<{ Params: { id: string } }>('/api/files/:id', { schema: { params }, config: { media: true } }, async (request, reply) => {
    const file = await findFile(request.params.id, request.user.id);
    if (!file) return fail(reply, 404, 'not-found');
    const range = readRange(request.headers.range ?? '', file.size);
    if (!range) return reply.code(416).header('content-range', `bytes */${file.size}`).send();
    const { start, end, whole } = range;
    const shown = file.kind !== 'file';
    reply.headers({
      // A web page someone sends must never open as a page of ours.
      'content-type': shown ? file.type : 'application/octet-stream',
      'content-disposition': `${shown ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(file.name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`,
      'content-length': end - start + 1,
      'accept-ranges': 'bytes',
      'cache-control': FOREVER,
      ...(!whole && { 'content-range': `bytes ${start}-${end}/${file.size}` }),
    });
    return reply.code(whole ? 200 : 206).send(createReadStream(pathOf(file.id), { start, end }));
  });
}
