import mongoose from 'mongoose';
import { loadLocalEnvFiles } from './env.js';

declare global {
  var __globalreachMongoPromise: Promise<boolean> | null | undefined;
  var __globalreachMongoListenersAttached: boolean | undefined;
  var __globalreachMongoLastError: string | null | undefined;
  var __globalreachMongoLastFailedAt: number | undefined;
}

const RECONNECT_COOLDOWN_MS = 2_000;
let switchingDatabase = false;

function hasExplicitDbName(uri: string): boolean {
  try {
    const normalized = uri.replace(/^mongodb(\+srv)?:\/\//, 'https://');
    const parsed = new URL(normalized);
    return parsed.pathname.replace(/^\/+/, '').trim().length > 0;
  } catch {
    return false;
  }
}

async function resolveScopedWriteDatabase(): Promise<string | null> {
  try {
    const db = mongoose.connection.db;
    if (!db) return null;
    const status = (await db.admin().command({ connectionStatus: 1 })) as {
      authInfo?: {
        authenticatedUserRoles?: Array<{ role?: string; db?: string }>;
      };
    };
    const roles = status?.authInfo?.authenticatedUserRoles || [];
    const hasGlobalWrite = roles.some(
      (r) =>
        r.role === 'readWriteAnyDatabase' ||
        r.role === 'atlasAdmin' ||
        r.role === 'root' ||
        r.role === 'dbAdminAnyDatabase',
    );
    if (hasGlobalWrite) return null;

    const scoped = roles.find(
      (r) =>
        (r.role === 'readWrite' || r.role === 'dbOwner') &&
        typeof r.db === 'string' &&
        r.db.trim().length > 0 &&
        r.db !== 'admin' &&
        r.db !== 'local',
    );
    return scoped?.db || null;
  } catch {
    return null;
  }
}

function sanitizeMongoDiagnostic(rawMessage: string): string {
  // Never leak connection strings, credentials, or raw URIs in diagnostics
  const stripped = rawMessage.replace(/mongodb(\+srv)?:\/\/\S+/gi, '[redacted-uri]');
  const lower = stripped.toLowerCase();

  if (
    lower.includes('ssl alert number 80') ||
    lower.includes('tlsv1 alert internal error') ||
    lower.includes('ip whitelist') ||
    lower.includes('ip that isn\'t whitelisted') ||
    lower.includes('could not connect to any servers in your mongodb atlas cluster')
  ) {
    return 'Could not complete TLS handshake with MongoDB Atlas. Confirm your cluster is active (not paused) and add your backend outbound IP (or 0.0.0.0/0 for Vercel serverless) to MongoDB Atlas Network Access.';
  }

  if (lower.includes('querysrv') || lower.includes('enotfound') || lower.includes('eservfail')) {
    return 'DNS SRV resolution failed for the MongoDB Atlas hostname. Verify the cluster address in MONGODB_URI.';
  }

  if (lower.includes('authentication failed') || lower.includes('bad auth')) {
    return 'MongoDB Atlas authentication failed. Verify the database username, URL-encoded password, and user privileges.';
  }

  if (lower.includes('invalid scheme') || lower.includes('invalid connection string')) {
    return 'MONGODB_URI format is invalid. Expected mongodb+srv://... or mongodb://...';
  }

  return 'Unable to establish connection to MongoDB Atlas.';
}

function attachConnectionListeners(): void {
  if (globalThis.__globalreachMongoListenersAttached) return;
  globalThis.__globalreachMongoListenersAttached = true;

  mongoose.connection.on('connected', () => {
    globalThis.__globalreachMongoLastError = null;
    globalThis.__globalreachMongoLastFailedAt = undefined;
    console.log(
      `[GLOBALREACH] MongoDB connected (db=${mongoose.connection.name || 'default'}).`,
    );
  });

  mongoose.connection.on('disconnected', () => {
    if (!switchingDatabase) {
      globalThis.__globalreachMongoPromise = null;
    }
  });

  mongoose.connection.on('error', (err) => {
    const msg = err instanceof Error ? err.message : String(err);
    const diagnostic = sanitizeMongoDiagnostic(msg);
    if (globalThis.__globalreachMongoLastError !== diagnostic) {
      globalThis.__globalreachMongoLastError = diagnostic;
      console.error('[GLOBALREACH] MongoDB connection error:', diagnostic);
    }
  });
}

function readMongoUriFromEnv(): string {
  let raw = process.env.MONGODB_URI?.trim() || '';
  if (
    (raw.startsWith('"') && raw.endsWith('"')) ||
    (raw.startsWith("'") && raw.endsWith("'"))
  ) {
    raw = raw.slice(1, -1).trim();
  }
  return raw;
}

export async function connectToDatabase(forceRetry = false): Promise<boolean> {
  loadLocalEnvFiles();

  const uri = readMongoUriFromEnv();
  if (!uri) {
    globalThis.__globalreachMongoLastError =
      'MONGODB_URI is not configured in server environment variables.';
    return false;
  }

  if (mongoose.connection.readyState === 1 && !switchingDatabase) {
    globalThis.__globalreachMongoLastError = null;
    return true;
  }

  attachConnectionListeners();

  if (globalThis.__globalreachMongoPromise) {
    return globalThis.__globalreachMongoPromise;
  }

  if (
    !forceRetry &&
    globalThis.__globalreachMongoLastFailedAt &&
    Date.now() - globalThis.__globalreachMongoLastFailedAt < RECONNECT_COOLDOWN_MS
  ) {
    return false;
  }

  const explicitDb = hasExplicitDbName(uri);
  const poolOptions = {
    family: 4,
    maxPoolSize: 10,
    minPoolSize: 0,
    maxConnecting: 2,
    maxIdleTimeMS: 30000,
    heartbeatFrequencyMS: 10000,
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  };

  const attempt = (async () => {
    try {
      await mongoose.connect(uri, {
        ...(!explicitDb ? { dbName: 'Globalreach' } : {}),
        ...poolOptions,
      });

      if (!explicitDb) {
        const scopedDb = await resolveScopedWriteDatabase();
        if (scopedDb && scopedDb !== mongoose.connection.name) {
          switchingDatabase = true;
          try {
            await mongoose.disconnect();
            await mongoose.connect(uri, {
              dbName: scopedDb,
              ...poolOptions,
            });
          } finally {
            switchingDatabase = false;
          }
        }
      }

      globalThis.__globalreachMongoLastError = null;
      globalThis.__globalreachMongoLastFailedAt = undefined;
      return mongoose.connection.readyState === 1;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const diagnostic = sanitizeMongoDiagnostic(msg);
      if (globalThis.__globalreachMongoLastError !== diagnostic) {
        globalThis.__globalreachMongoLastError = diagnostic;
        console.error('[GLOBALREACH] Failed to connect to MongoDB:', diagnostic);
      }
      globalThis.__globalreachMongoLastFailedAt = Date.now();
      globalThis.__globalreachMongoPromise = null;
      return false;
    }
  })();

  globalThis.__globalreachMongoPromise = attempt;
  return attempt;
}

export function getDatabaseHealth(): {
  uriConfigured: boolean;
  connected: boolean;
  readyState: number;
  diagnostic: string | null;
} {
  loadLocalEnvFiles();
  const uriConfigured = Boolean(readMongoUriFromEnv());
  const readyState = mongoose.connection.readyState;
  const connected = readyState === 1;
  return {
    uriConfigured,
    connected,
    readyState,
    diagnostic: connected
      ? null
      : uriConfigured
        ? globalThis.__globalreachMongoLastError || 'MongoDB connection is not active.'
        : 'MONGODB_URI is not configured in server environment variables.',
  };
}
