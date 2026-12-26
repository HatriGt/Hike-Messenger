import { fileURLToPath } from 'node:url';
import { buildApp } from '../src/app.ts';
import { readConfig } from '../src/config.ts';
import { connect, migrate } from '../src/db.ts';
import { startPostgres } from './local-postgres.ts';

const postgres = await startPostgres(fileURLToPath(new URL('../.data', import.meta.url)), 5434);
const config = readConfig({ DATABASE_URL: postgres.url, ...process.env });
const db = connect(config.databaseUrl);
await migrate(db);

const app = await buildApp(db, config, {
  logger: true,
  // No mail server here, so print the email instead.
  mail: config.smtpUrl ? undefined : async (to, subject, text) => console.log(`\nEmail to ${to}: ${subject}\n${text}\n`),
});
await app.listen({ host: config.host, port: config.port });
console.log(`Hike server is ready on http://${config.host}:${config.port}`);

process.once('SIGINT', async () => {
  await app.close();
  await db.end();
  await postgres.stop();
  process.exit(0);
});
