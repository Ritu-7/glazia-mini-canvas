import dns from 'node:dns';

dns.setServers(['8.8.8.8', '8.8.4.4']);

import { connectDB } from './db';
import { config } from './config';
import app from './app';

async function main() {
  await connectDB();
  app.listen(config.port, () => {
    console.log(`Server running on http://localhost:${config.port}`);
  });
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Server startup failed');
  process.exitCode = 1;
});
