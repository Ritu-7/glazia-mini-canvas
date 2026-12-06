import dotenv from 'dotenv';
import { isIP } from 'node:net';

dotenv.config();

function requireEnv(name: string): string {
  const val = process.env[name];
  if (!val) throw new Error(`Missing required environment variable: ${name}`);
  return val;
}

function parseMongoUri(value: string): string {
  if (!/^mongodb(?:\+srv)?:\/\//i.test(value)) {
    throw new Error('MONGODB_URI must use the mongodb:// or mongodb+srv:// scheme');
  }

  let uri: URL;
  try {
    uri = new URL(value);
  } catch {
    throw new Error('MONGODB_URI is not a valid MongoDB connection URI');
  }

  if (!uri.hostname) {
    throw new Error('MONGODB_URI must include a database host');
  }

  if (uri.protocol === 'mongodb+srv:' && uri.port) {
    throw new Error('MONGODB_URI using mongodb+srv:// must not include a port');
  }

  return value;
}

function parseDnsServers(value: string | undefined): string[] {
  if (!value?.trim()) return [];

  const servers = value.split(',').map((server) => server.trim());
  if (servers.some((server) => !server || isIP(server) === 0)) {
    throw new Error('MONGODB_DNS_SERVERS must be a comma-separated list of IP addresses');
  }
  return servers;
}

function parsePort(value: string | undefined): number {
  if (!value) return 5000;

  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }
  return port;
}

export const config = {
  port: parsePort(process.env.PORT),
  mongoUri: parseMongoUri(requireEnv('MONGODB_URI')),
  mongoDnsServers: parseDnsServers(process.env.MONGODB_DNS_SERVERS),
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
};
