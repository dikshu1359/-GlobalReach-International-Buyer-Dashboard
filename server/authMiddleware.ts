import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { getDatabaseHealth } from './db.js';
import type { DataStore } from './store.js';
import type { StoredUser } from './types.js';

export const SESSION_COOKIE_NAME = 'gr_session';

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

export function getJwtSecret(): string {
  return process.env.JWT_SECRET?.trim() || EPHEMERAL_FALLBACK_SECRET;
}

export interface SessionTokenPayload {
  userId: string;
  email: string;
  rememberMe: boolean;
}

export interface AuthedRequest extends Request {
  authUser?: StoredUser;
}

export function signSessionToken(payload: SessionTokenPayload): string {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: payload.rememberMe ? '30d' : '12h',
    issuer: 'globalreach',
    audience: 'globalreach-workspace',
  });
}

export function verifySessionToken(token: string): SessionTokenPayload {
  const decoded = jwt.verify(token, getJwtSecret(), {
    issuer: 'globalreach',
    audience: 'globalreach-workspace',
  });
  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof (decoded as SessionTokenPayload).userId !== 'string'
  ) {
    throw new Error('Invalid token payload');
  }
  return decoded as SessionTokenPayload;
}

type HeaderOnlyRequest = {
  headers: Record<string, string | string[] | undefined>;
  secure?: boolean;
};

function firstHeaderValue(val: string | string[] | undefined): string {
  if (typeof val === 'string') return val.split(',')[0].trim();
  if (Array.isArray(val) && val.length > 0) return String(val[0]).split(',')[0].trim();
  return '';
}

function isHttpsRequest(req: HeaderOnlyRequest): boolean {
  if (req.secure) return true;
  const proto = firstHeaderValue(req.headers['x-forwarded-proto']).toLowerCase();
  if (proto === 'https') return true;
  if (proto === 'http') {
    const origin = firstHeaderValue(req.headers.origin).toLowerCase();
    const referer = firstHeaderValue(req.headers.referer).toLowerCase();
    if (origin.startsWith('https://') || referer.startsWith('https://')) return true;
    return false;
  }
  const origin = firstHeaderValue(req.headers.origin).toLowerCase();
  const referer = firstHeaderValue(req.headers.referer).toLowerCase();
  if (origin.startsWith('https://') || referer.startsWith('https://')) return true;
  if (origin.startsWith('http://') || referer.startsWith('http://')) return false;
  return process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';
}

function isCrossSiteOrEmbedded(req: HeaderOnlyRequest): boolean {
  if (firstHeaderValue(req.headers['x-embedded-frame']) === '1') return true;
  const secFetchSite = firstHeaderValue(req.headers['sec-fetch-site']).toLowerCase();
  if (secFetchSite === 'cross-site') return true;
  const origin = firstHeaderValue(req.headers.origin);
  const host =
    firstHeaderValue(req.headers['x-forwarded-host']) ||
    firstHeaderValue(req.headers.host);
  if (origin && host) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      if (originHost !== host.toLowerCase()) return true;
    } catch {
      // ignore malformed origin
    }
  }
  return false;
}

function buildCookieAttributes(req: HeaderOnlyRequest): string[] {
  const https = isHttpsRequest(req);
  if (!https) {
    return ['SameSite=Lax'];
  }
  if (isCrossSiteOrEmbedded(req)) {
    return ['Secure', 'SameSite=None', 'Partitioned'];
  }
  return ['Secure', 'SameSite=Lax'];
}

export function setSessionCookie(
  req: Request,
  res: Response,
  token: string,
  rememberMe: boolean,
): void {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
  ];
  if (rememberMe) {
    parts.push(`Max-Age=${30 * 24 * 60 * 60}`);
  }
  parts.push(...buildCookieAttributes(req));
  res.append('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
    ...buildCookieAttributes(req),
  ];
  res.append('Set-Cookie', parts.join('; '));
}

export function getAllowedOrigins(req?: HeaderOnlyRequest): Set<string> {
  const allowed = new Set<string>([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://0.0.0.0:3000',
  ]);

  const clientUrlEnv = process.env.CLIENT_URL?.trim();
  if (clientUrlEnv) {
    for (const raw of clientUrlEnv.split(',')) {
      const trimmed = raw.trim().replace(/\/+$/, '');
      if (trimmed) allowed.add(trimmed);
    }
  }

  const appUrlEnv = process.env.APP_URL?.trim();
  if (appUrlEnv) {
    allowed.add(appUrlEnv.replace(/\/+$/, ''));
  }

  for (const vercelHost of [
    process.env.VERCEL_URL?.trim(),
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim(),
  ]) {
    if (vercelHost) {
      const clean = vercelHost.replace(/^https?:\/\//, '').replace(/\/+$/, '');
      if (clean) allowed.add(`https://${clean}`);
    }
  }

  if (req) {
    const xfHost = req.headers['x-forwarded-host'];
    const host =
      typeof xfHost === 'string' && xfHost.trim()
        ? xfHost.split(',')[0].trim()
        : typeof req.headers.host === 'string'
          ? req.headers.host
          : undefined;
    if (host) {
      const proto = isHttpsRequest(req) ? 'https' : 'http';
      allowed.add(`${proto}://${host}`);
      allowed.add(`https://${host}`);
      allowed.add(`http://${host}`);
    }
  }

  return allowed;
}

export function csrfProtection(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    next();
    return;
  }

  const requestedWith = req.headers['x-requested-with'];
  if (requestedWith !== 'XMLHttpRequest') {
    res.status(403).json({
      error: 'CSRF verification failed: missing required request header.',
    });
    return;
  }

  const originHeader = req.headers.origin;
  if (originHeader) {
    const normalized = originHeader.replace(/\/+$/, '');
    const allowed = getAllowedOrigins(req);
    if (!allowed.has(normalized)) {
      res.status(403).json({
        error: 'CSRF verification failed: origin is not permitted.',
      });
      return;
    }
  }

  next();
}

export function requireDatabaseReady(store: DataStore) {
  return (_req: Request, res: Response, next: NextFunction): void => {
    if (!store.isReady()) {
      const dbHealth = getDatabaseHealth();
      const message = dbHealth.uriConfigured
        ? dbHealth.diagnostic ||
          'MongoDB is temporarily unavailable on the server. Please retry.'
        : 'MongoDB is not connected on the server. Configure MONGODB_URI in server environment variables to enable database persistence.';
      res.status(503).json({
        error: message,
      });
      return;
    }
    next();
  };
}

export function createRequireAuth(store: DataStore) {
  return async (
    req: AuthedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const cookies = (req.cookies || {}) as Record<string, string | undefined>;
    let token = cookies[SESSION_COOKIE_NAME];

    if (!token) {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.slice('Bearer '.length).trim();
      }
    }

    if (!token) {
      res.status(401).json({
        error: 'Authentication required. Sign in to continue.',
      });
      return;
    }

    let payload: SessionTokenPayload;
    try {
      payload = verifySessionToken(token);
    } catch {
      clearSessionCookie(req, res);
      res.status(401).json({
        error: 'Your session has expired. Please sign in again.',
      });
      return;
    }

    if (!store.isReady()) {
      res.status(503).json({
        error:
          'Database is temporarily unavailable. Your session is preserved—please retry.',
      });
      return;
    }

    try {
      const user = await store.findUserById(payload.userId);
      if (!user || user.accountStatus !== 'active') {
        clearSessionCookie(req, res);
        res.status(401).json({
          error: 'Session is no longer valid. Please sign in again.',
        });
        return;
      }
      req.authUser = user;
      next();
    } catch {
      res.status(503).json({
        error:
          'Unable to verify account right now due to a temporary database error. Please retry.',
      });
    }
  };
}

export function createAuthRateLimiters() {
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many login attempts. Please wait 15 minutes and try again.',
    },
  });

  const registerLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many registration attempts. Please try again later.',
    },
  });

  const passwordResetLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many password reset requests. Please try again later.',
    },
  });

  return { loginLimiter, registerLimiter, passwordResetLimiter };
}
