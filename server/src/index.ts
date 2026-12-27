import { buildApp } from './app.ts';
import { readConfig } from './config.ts';
import { removeUnsent } from './files.ts';
import { connect, migrate } from './db.ts';
import { removeExpired } from './sessions.ts';

const config = readConfig();
const db = connect(config.databaseUrl);
await migrate(db);

const app = await buildApp(db, config, { logger: true });
await app.listen({ host: config.host, port: config.port });
console.log(`Hike server is ready on port ${config.port}`);

const clean = () =>
  Promise.all([removeExpired(db), removeUnsent(db, config.filesDir)]).catch((error) => console.error('Clean-up failed:', error.message));
clean();
setInterval(clean, 3_600_000).unref();

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, async () => {
    await app.close();
    await db.end();
    process.exit(0);
  });
}
