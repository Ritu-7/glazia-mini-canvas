import dns from 'node:dns';
import mongoose from 'mongoose';
import { config } from './config';

export async function connectDB(): Promise<void> {
  if (config.mongoDnsServers.length > 0) {
    dns.setServers(config.mongoDnsServers);
    console.log(`Using configured MongoDB DNS servers: ${config.mongoDnsServers.join(', ')}`);
  }

  try {
    await mongoose.connect(config.mongoUri);
    console.log('MongoDB connected');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const code = error && typeof error === 'object' && 'code' in error
      ? String(error.code)
      : '';

    if (/querySrv/i.test(message) || ['ESERVFAIL', 'EBADRESP', 'ENOTFOUND'].includes(code)) {
      throw new Error(
        `MongoDB SRV DNS lookup failed (${code || 'DNS error'}). Verify the Atlas hostname and ` +
        'that the configured DNS resolver can resolve SRV records.'
      );
    }

    if (code === '18' || /authentication failed/i.test(message)) {
      throw new Error(
        'MongoDB authentication failed. Verify the Atlas database username and password.'
      );
    }

    if (
      ['ECONNREFUSED', 'ETIMEDOUT', 'EHOSTUNREACH', 'ENETUNREACH'].includes(code) ||
      /server selection timed out/i.test(message)
    ) {
      throw new Error(
        'MongoDB servers could not be reached. Check that the Atlas cluster is available, ' +
        'the client IP is in the Atlas IP access list, and outbound access to port 27017 is allowed.'
      );
    }

    const safeMessage = message.replace(
      /mongodb(?:\+srv)?:\/\/[^\s@]+@/gi,
      'mongodb+srv://[redacted]@'
    );
    throw new Error(`MongoDB connection failed: ${safeMessage}`);
  }
}
