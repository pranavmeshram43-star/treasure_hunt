import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import cookieParser from 'cookie-parser';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Cryptographic signing key for team session cookies (never logged or exposed)
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const SESSION_COOKIE_NAME = 'hth2027_team_session';
const DOMAIN_PEPPER = 'HITECH_TREASURE_HUNT_2027_V1';

// Simple in-memory sliding-window rate limiter per IP + bucket
const rateBuckets = new Map<string, number[]>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    rateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return true;
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function verifySameOrigin(req: Request, res: Response, next: NextFunction): void {
  const requestedWith = req.headers['x-requested-with'];
  if (requestedWith === 'HitechTreasureHunt2027') {
    next();
    return;
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
        next();
        return;
      }
    } catch {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }
  }
  res.status(403).json({ error: 'Cross-origin request rejected.' });
}

interface TeamSessionPayload {
  teamId: string;
  teamName: string;
  progressKey: string;
  issuedAt: number;
  expiresAt: number;
}

function signSession(payload: TeamSessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

function verifySession(token: string): TeamSessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(data)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as TeamSessionPayload;
    if (
      !parsed ||
      typeof parsed.teamId !== 'string' ||
      typeof parsed.teamName !== 'string' ||
      typeof parsed.progressKey !== 'string' ||
      typeof parsed.expiresAt !== 'number' ||
      Date.now() > parsed.expiresAt
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function normalizeTeamName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

function normalizeAnswer(answer: string): string {
  return answer.trim().replace(/\s+/g, ' ').toLowerCase();
}

function deriveTeamHash(teamName: string, accessCode: string): string {
  const input = `${DOMAIN_PEPPER}:TEAM:${normalizeTeamName(teamName)}:${accessCode.trim()}`;
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

function deriveStageHash(stageId: string, password: string): string {
  const input = `${DOMAIN_PEPPER}:STAGE:${stageId.trim()}:${normalizeAnswer(password)}`;
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

function setSessionCookie(res: Response, token: string): void {
  const maxAgeSeconds = 60 * 60 * 24 * 3; // 3 days
  const cookieHeader = `${SESSION_COOKIE_NAME}=${encodeURIComponent(
    token
  )}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=None; Partitioned`;
  res.setHeader('Set-Cookie', cookieHeader);
}

function clearSessionCookie(res: Response): void {
  const cookieHeader = `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`;
  res.setHeader('Set-Cookie', cookieHeader);
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  // Health endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  // Rate-limited cryptographic hash derivation for Team Login
  app.post('/api/crypto/team-hash', verifySameOrigin, (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`team-hash:${ip}`, 30, 60_000)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait a minute and try again.' });
      return;
    }
    const { teamName, accessCode } = req.body as { teamName?: unknown; accessCode?: unknown };
    if (
      typeof teamName !== 'string' ||
      typeof accessCode !== 'string' ||
      teamName.trim().length < 2 ||
      teamName.trim().length > 80 ||
      accessCode.trim().length < 4 ||
      accessCode.trim().length > 64
    ) {
      res.status(400).json({ error: 'Invalid Team Name or Access Code.' });
      return;
    }
    res.json({ hash: deriveTeamHash(teamName, accessCode) });
  });

  // Rate-limited cryptographic hash derivation for Puzzle & Final Story Passwords
  app.post('/api/crypto/stage-hash', verifySameOrigin, (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`stage-hash:${ip}`, 40, 60_000)) {
      res.status(429).json({ error: 'Too many verification attempts. Please wait a moment and try again.' });
      return;
    }
    const { stageId, password } = req.body as { stageId?: unknown; password?: unknown };
    if (
      typeof stageId !== 'string' ||
      typeof password !== 'string' ||
      !/^[a-zA-Z0-9_-]{1,128}$/.test(stageId) ||
      password.trim().length < 1 ||
      password.trim().length > 160
    ) {
      res.status(400).json({ error: 'Invalid verification input.' });
      return;
    }
    res.json({ hash: deriveStageHash(stageId, password) });
  });

  // Create signed HttpOnly team session cookie
  app.post('/api/team-session/create', verifySameOrigin, (req: Request, res: Response) => {
    const { teamId, teamName, progressKey } = req.body as {
      teamId?: unknown;
      teamName?: unknown;
      progressKey?: unknown;
    };
    if (
      typeof teamId !== 'string' ||
      typeof teamName !== 'string' ||
      typeof progressKey !== 'string' ||
      !/^[a-zA-Z0-9_-]{1,128}$/.test(teamId) ||
      teamName.trim().length < 2 ||
      teamName.trim().length > 80 ||
      !/^[a-zA-Z0-9_-]{24,64}$/.test(progressKey)
    ) {
      res.status(400).json({ error: 'Invalid session payload.' });
      return;
    }
    const now = Date.now();
    const payload: TeamSessionPayload = {
      teamId,
      teamName: teamName.trim(),
      progressKey,
      issuedAt: now,
      expiresAt: now + 1000 * 60 * 60 * 24 * 3,
    };
    const token = signSession(payload);
    setSessionCookie(res, token);
    res.json({ session: { teamId: payload.teamId, teamName: payload.teamName, progressKey: payload.progressKey } });
  });

  // Restore current signed team session on refresh/reopen
  app.get('/api/team-session/current', (req: Request, res: Response) => {
    const rawCookie = req.cookies?.[SESSION_COOKIE_NAME];
    const verified = verifySession(typeof rawCookie === 'string' ? rawCookie : '');
    if (!verified) {
      res.json({ session: null });
      return;
    }
    res.json({
      session: {
        teamId: verified.teamId,
        teamName: verified.teamName,
        progressKey: verified.progressKey,
      },
    });
  });

  // Clear signed team session
  app.post('/api/team-session/logout', verifySameOrigin, (_req: Request, res: Response) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build artifacts not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HITECH TREASURE HUNT 2027 server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
