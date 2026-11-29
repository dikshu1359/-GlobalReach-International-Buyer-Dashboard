import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router, type Request, type Response } from 'express';
import {
  clearSessionCookie,
  createAuthRateLimiters,
  createRequireAuth,
  requireDatabaseReady,
  setSessionCookie,
  signSessionToken,
  type AuthedRequest,
} from '../authMiddleware.js';
import { isEmailConfigured, sendPasswordResetEmail } from '../email.js';
import { sanitizeUser, type DataStore } from '../store.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Precomputed bcrypt hash for constant-time comparison when an account is not found
const DUMMY_BCRYPT_HASH =
  '$2b$12$CwTycUXWue0Thq9StjUM0uJ8u1q1pQ5F5C3z2G5x9iM9yG8W2w5yK';

function validatePasswordPolicy(password: string): string | null {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (password.length > 128) {
    return 'Password must be 128 characters or fewer.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must include at least one uppercase letter.';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must include at least one lowercase letter.';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must include at least one number.';
  }
  return null;
}

function resolveClientOrigin(req: Request): string {
  const configured = process.env.CLIENT_URL?.split(',')[0]?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  const origin = req.headers.origin;
  if (origin) return origin.replace(/\/+$/, '');
  const xfHost = req.headers['x-forwarded-host'];
  const host =
    typeof xfHost === 'string' && xfHost.trim()
      ? xfHost.split(',')[0].trim()
      : req.headers.host || 'localhost:3000';
  const xfProto = req.headers['x-forwarded-proto'];
  const proto =
    typeof xfProto === 'string' ? xfProto.split(',')[0].trim() : req.protocol || 'http';
  return `${proto}://${host}`;
}

export function createAuthRouter(store: DataStore): Router {
  const router = Router();
  const dbGuard = requireDatabaseReady(store);
  const requireAuth = createRequireAuth(store);
  const { loginLimiter, registerLimiter, passwordResetLimiter } =
    createAuthRateLimiters();

  router.post(
    '/register',
    registerLimiter,
    dbGuard,
    async (req: Request, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const fullName =
        typeof body.fullName === 'string' ? body.fullName.trim() : '';
      const rawEmail =
        typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const confirmPassword =
        typeof body.confirmPassword === 'string' ? body.confirmPassword : '';

      if (fullName.length < 2 || fullName.length > 120) {
        res.status(400).json({
          error: 'Full name must be between 2 and 120 characters.',
        });
        return;
      }

      if (!rawEmail || rawEmail.length > 200 || !EMAIL_REGEX.test(rawEmail)) {
        res.status(400).json({
          error: 'Enter a valid email address.',
        });
        return;
      }

      const policyError = validatePasswordPolicy(password);
      if (policyError) {
        res.status(400).json({ error: policyError });
        return;
      }

      if (password !== confirmPassword) {
        res.status(400).json({
          error: 'Password and Confirm Password do not match.',
        });
        return;
      }

      try {
        const existing = await store.findUserByEmail(rawEmail);
        if (existing) {
          res.status(409).json({
            error: 'An account with this email address is already registered.',
          });
          return;
        }

        const passwordHash = await bcrypt.hash(password, 12);
        const created = await store.createUser({
          fullName,
          email: rawEmail,
          passwordHash,
        });

        res.status(201).json({
          ok: true,
          message: 'Registration successful. You can now sign in with your email and password.',
          user: sanitizeUser(created),
        });
      } catch (err) {
        const code = (err as { code?: number } | null)?.code;
        if (code === 11000) {
          res.status(409).json({
            error: 'An account with this email address is already registered.',
          });
          return;
        }
        if (code === 8000) {
          console.error('[GLOBALREACH] MongoDB permission error on register (code 8000).');
          res.status(503).json({
            error:
              'Database user lacks write permissions for the target MongoDB database. Check MONGODB_URI database name and Atlas user roles.',
          });
          return;
        }
        console.error(
          '[GLOBALREACH] Register error:',
          err instanceof Error ? err.message : err,
        );
        res.status(500).json({
          error: 'Unable to complete registration. Please try again.',
        });
      }
    },
  );

  router.post(
    '/login',
    loginLimiter,
    dbGuard,
    async (req: Request, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const rawEmail =
        typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const rememberMe = Boolean(body.rememberMe);

      if (!rawEmail || !EMAIL_REGEX.test(rawEmail) || !password) {
        res.status(400).json({
          error: 'Enter both a valid email address and your password.',
        });
        return;
      }

      try {
        const user = await store.findUserByEmail(rawEmail);
        const targetHash = user ? user.passwordHash : DUMMY_BCRYPT_HASH;
        const passwordValid = await bcrypt.compare(password, targetHash);

        if (!user || !passwordValid) {
          res.status(401).json({
            error: 'Invalid email or password.',
          });
          return;
        }

        if (user.accountStatus !== 'active') {
          res.status(403).json({
            error: 'This account is currently suspended or inactive.',
          });
          return;
        }

        const token = signSessionToken({
          userId: user.userId,
          email: user.email,
          rememberMe,
        });
        setSessionCookie(req, res, token, rememberMe);

        res.json({
          ok: true,
          message: 'Signed in successfully.',
          user: sanitizeUser(user),
        });
      } catch {
        res.status(500).json({
          error: 'Unable to sign in right now. Please try again.',
        });
      }
    },
  );

  router.post('/logout', (req: Request, res: Response) => {
    clearSessionCookie(req, res);
    res.json({ ok: true, message: 'Signed out successfully.' });
  });

  router.get('/me', requireAuth, (req: AuthedRequest, res: Response) => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }
    res.json({
      ok: true,
      user: sanitizeUser(req.authUser),
    });
  });

  router.post(
    '/forgot-password',
    passwordResetLimiter,
    dbGuard,
    async (req: Request, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const rawEmail =
        typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';

      if (!rawEmail || !EMAIL_REGEX.test(rawEmail)) {
        res.status(400).json({ error: 'Enter a valid email address.' });
        return;
      }

      if (!isEmailConfigured()) {
        res.status(503).json({
          ok: false,
          emailConfigured: false,
          error:
            'Email delivery is not configured on this server. Configure EMAIL_SERVICE_CONFIG in your server environment variables to send password reset links.',
        });
        return;
      }

      try {
        const user = await store.findUserByEmail(rawEmail);
        if (user && user.accountStatus === 'active') {
          const rawToken = crypto.randomBytes(32).toString('hex');
          const tokenHash = crypto
            .createHash('sha256')
            .update(rawToken)
            .digest('hex');
          const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
          await store.setPasswordResetToken(user.userId, tokenHash, expiresAt);

          const clientOrigin = resolveClientOrigin(req);
          const resetUrl = `${clientOrigin}/reset-password?token=${encodeURIComponent(rawToken)}`;
          await sendPasswordResetEmail({
            to: user.email,
            fullName: user.fullName,
            resetUrl,
            expiresMinutes: 30,
          });
        }

        res.json({
          ok: true,
          message:
            'If an active account exists for that email address, a password reset link has been sent (valid for 30 minutes).',
        });
      } catch {
        res.status(500).json({
          error: 'Failed to dispatch password reset email. Check your EMAIL_SERVICE_CONFIG settings.',
        });
      }
    },
  );

  router.post(
    '/reset-password',
    passwordResetLimiter,
    dbGuard,
    async (req: Request, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const rawToken = typeof body.token === 'string' ? body.token.trim() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const confirmPassword =
        typeof body.confirmPassword === 'string' ? body.confirmPassword : '';

      if (!rawToken || rawToken.length < 16 || rawToken.length > 256) {
        res.status(400).json({ error: 'A valid reset token is required.' });
        return;
      }

      const policyError = validatePasswordPolicy(password);
      if (policyError) {
        res.status(400).json({ error: policyError });
        return;
      }

      if (password !== confirmPassword) {
        res.status(400).json({
          error: 'New password and confirmation do not match.',
        });
        return;
      }

      try {
        const tokenHash = crypto
          .createHash('sha256')
          .update(rawToken)
          .digest('hex');
        const user = await store.findUserByValidResetToken(tokenHash);
        if (!user) {
          res.status(400).json({
            error: 'This password reset link is invalid or has expired.',
          });
          return;
        }

        const newPasswordHash = await bcrypt.hash(password, 12);
        await store.updateUserPasswordAndClearReset(user.userId, newPasswordHash);
        clearSessionCookie(req, res);

        res.json({
          ok: true,
          message: 'Your password has been updated. You can now sign in with your new password.',
        });
      } catch {
        res.status(500).json({
          error: 'Unable to reset password right now. Please try again.',
        });
      }
    },
  );

  return router;
}
