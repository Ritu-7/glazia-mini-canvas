import { connectDB } from './db';
import { config } from './config';
import app from './app';

async function main() {
  await connectDB();
  app.listen(config.port, () => {
    console.log(`Server running on http://localhost:${config.port}`);
  });
}

main();
