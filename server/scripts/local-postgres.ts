import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import pg from 'pg';

const run = promisify(execFile);

/** A private Postgres 16 for this machine only. Real servers use their own database. */
export async function startPostgres(folder: string, port: number) {
  const os = process.platform === 'win32' ? 'windows' : process.platform;
  const { initdb, pg_ctl } = (await import(`@embedded-postgres/${os}-${process.arch}`)) as Record<string, string>;
  const url = `postgres://hike:hike@127.0.0.1:${port}`;

  if (!existsSync(join(folder, 'PG_VERSION'))) {
    const passwordFile = `${folder}.pw`;
    await writeFile(passwordFile, 'hike\n');
    await run(initdb, ['-D', folder, '-U', 'hike', '-A', 'scram-sha-256', `--pwfile=${passwordFile}`, '-E', 'UTF8', '--locale=C']);
    await rm(passwordFile);
  }

  // pg_ctl gives up administrator rights first. Postgres itself refuses to start with them.
  const control = (...args: string[]) =>
    new Promise<void>((resolve, reject) => {
      const child = execFile(pg_ctl, ['-D', folder, '-w', ...args]);
      // The database keeps these pipes open, so wait for the exit and not for them to close.
      child.stdout?.destroy();
      child.stderr?.destroy();
      child.on('error', reject);
      child.on('exit', (code) => (code ? reject(new Error(`pg_ctl ${args.at(-1)} failed. See ${folder}.log`)) : resolve()));
    });
  if (existsSync(join(folder, 'postmaster.pid'))) await control('-m', 'fast', 'stop').catch(() => undefined);
  await control('-l', `${folder}.log`, '-o', `-p ${port} -h 127.0.0.1`, 'start');

  const admin = new pg.Client(`${url}/postgres`);
  await admin.connect();
  const { rowCount } = await admin.query(`select 1 from pg_database where datname = 'hike'`);
  if (!rowCount) await admin.query('create database hike');
  await admin.end();
  return { url: `${url}/hike`, stop: () => control('-m', 'fast', 'stop') };
}
