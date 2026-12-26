import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';

export type Db = pg.Pool;

export function connect(url: string): Db {
  const db = new pg.Pool({ connectionString: url, max: 10 });
  // A dropped idle connection is replaced on the next query. Without this it would crash the server.
  db.on('error', (error) => console.error('Database connection lost:', error.message));
  return db;
}

export async function inTransaction<T>(db: Db, work: (client: pg.PoolClient) => Promise<T>) {
  const client = await db.connect();
  try {
    await client.query('begin');
    const result = await work(client);
    await client.query('commit');
    return result;
  } catch (error) {
    await client.query('rollback').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

/** Runs each new file in `migrations/` once, in name order. */
export async function migrate(db: Db) {
  const folder = new URL('../migrations/', import.meta.url);
  const files = (await readdir(folder)).filter((name) => name.endsWith('.sql')).sort();
  await inTransaction(db, async (client) => {
    await client.query('select pg_advisory_xact_lock(4180)');
    await client.query('create table if not exists migrations (name text primary key)');
    const { rows } = await client.query<{ name: string }>('select name from migrations');
    const done = new Set(rows.map((row) => row.name));
    for (const name of files.filter((file) => !done.has(file))) {
      await client.query(await readFile(new URL(name, folder), 'utf8'));
      await client.query('insert into migrations values ($1)', [name]);
    }
  });
}
