import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express, { type Response } from 'express';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  deleteUserAccountData,
  getMediaAssetForUser,
  getUserPlannerVersion,
  loadUserPlanner,
  saveMediaAsset,
  saveUserPlanner,
  type AuthUserMetadata,
} from './src/db/plannerRepo.ts';
import { adminAuth } from './src/lib/firebase-admin.ts';
import type { PlannerData } from './src/types/planner.ts';

const PORT = Number(process.env['PORT'] ?? 3000);
const isProduction = process.env['NODE_ENV'] === 'production';

// Active SSE connections per verified user UID for real-time cross-device sync notifications
const sseClientsByUid = new Map<string, Set<Response>>();

function broadcastSyncUpdate(uid: string, version: number, updatedAt: string, clientId?: string) {
  const listeners = sseClientsByUid.get(uid);
  if (!listeners || listeners.size === 0) return;
  const payload = JSON.stringify({ type: 'planner_updated', version, updatedAt, clientId });
  for (const res of listeners) {
    try {
      res.write(`data: ${payload}\n\n`);
    } catch {
      listeners.delete(res);
    }
  }
}

function extractAuthMetadata(req: AuthRequest): AuthUserMetadata {
  const decoded = req.user!;
  const signInProvider =
    (decoded.firebase as { sign_in_provider?: string } | undefined)?.sign_in_provider ??
    'google.com';
  return {
    uid: decoded.uid,
    email: decoded.email ?? '',
    phoneNumber: decoded.phone_number ?? '',
    displayName: typeof decoded.name === 'string' ? decoded.name : '',
    photoUrl: typeof decoded.picture === 'string' ? decoded.picture : '',
    authProvider: signInProvider,
  };
}

const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const MAX_MEDIA_BYTES = 2_500_000;

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8mb' }));

  // Health check (does not touch DB eagerly)
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Load authenticated user's complete cloud planner data
  app.get('/api/planner', requireAuth, async (req: AuthRequest, res) => {
    try {
      const meta = extractAuthMetadata(req);
      const result = await loadUserPlanner(meta);
      res.json(result);
    } catch (error: unknown) {
      console.error('GET /api/planner error:', error);
      res.status(500).json({ error: 'Unable to load your planner data. Please try again.' });
    }
  });

  // Lightweight version check for cross-device focus refresh
  app.get('/api/planner/version', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const versionInfo = await getUserPlannerVersion(uid);
      res.json(versionInfo ?? { version: 0, updatedAt: null });
    } catch (error: unknown) {
      console.error('GET /api/planner/version error:', error);
      res.status(500).json({ error: 'Unable to check sync status.' });
    }
  });

  // Save authenticated user's planner state with optimistic concurrency conflict check
  app.put('/api/planner', requireAuth, async (req: AuthRequest, res) => {
    try {
      const meta = extractAuthMetadata(req);
      const body = req.body as {
        data?: PlannerData;
        expectedVersion?: number;
        clientId?: string;
      };

      if (!body || !body.data || typeof body.data !== 'object' || !body.data.profile) {
        res.status(400).json({ error: 'Invalid planner payload.' });
        return;
      }

      const result = await saveUserPlanner(meta, body.data, body.expectedVersion);

      if (!result.ok && result.conflict) {
        const latest = await loadUserPlanner(meta);
        res.status(409).json({
          error: 'Newer changes were saved from another device.',
          conflict: true,
          latest,
        });
        return;
      }

      if (result.ok) {
        broadcastSyncUpdate(meta.uid, result.version, result.updatedAt, body.clientId);
        res.json({
          ok: true,
          version: result.version,
          updatedAt: result.updatedAt,
        });
      }
    } catch (error: unknown) {
      console.error('PUT /api/planner error:', error);
      res.status(500).json({ error: 'Unable to save changes to your cloud account.' });
    }
  });

  // Real-time Server-Sent Events stream for instant cross-device notifications
  app.get('/api/planner/stream', async (req, res) => {
    const authHeader = req.headers.authorization;
    const token =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice('Bearer '.length).trim()
        : '';
    if (!token) {
      res.status(401).json({ error: 'Unauthorized: Missing token' });
      return;
    }

    let uid = '';
    try {
      const decoded = await adminAuth.verifyIdToken(token);
      uid = decoded.uid;
    } catch {
      res.status(401).json({ error: 'Unauthorized: Invalid token' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    let set = sseClientsByUid.get(uid);
    if (!set) {
      set = new Set<Response>();
      sseClientsByUid.set(uid, set);
    }
    set.add(res);
    res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);

    const keepAlive = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(keepAlive);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      const current = sseClientsByUid.get(uid);
      if (current) {
        current.delete(res);
        if (current.size === 0) sseClientsByUid.delete(uid);
      }
    });
  });

  // Upload a private image asset to cloud media_assets table
  app.post('/api/media', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const body = req.body as { dataUrl?: string };
      const dataUrl = typeof body?.dataUrl === 'string' ? body.dataUrl : '';
      const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!match) {
        res.status(400).json({ error: 'Invalid image upload format.' });
        return;
      }

      const mimeType = match[1].toLowerCase();
      const base64Payload = match[2];
      if (!ALLOWED_IMAGE_MIME.has(mimeType)) {
        res.status(400).json({ error: 'Unsupported image format. Please use JPEG, PNG, or WebP.' });
        return;
      }

      const byteSize = Math.floor((base64Payload.length * 3) / 4);
      if (byteSize > MAX_MEDIA_BYTES) {
        res.status(413).json({ error: 'Image is too large. Maximum size is 2.5 MB.' });
        return;
      }

      const assetId = `img-${crypto.randomUUID()}`;
      await saveMediaAsset(uid, assetId, mimeType, base64Payload, byteSize);
      res.status(201).json({
        id: assetId,
        url: `/api/media/${assetId}`,
      });
    } catch (error: unknown) {
      console.error('POST /api/media error:', error);
      res.status(500).json({ error: 'Unable to upload image right now.' });
    }
  });

  // Fetch private image asset (owner-only verified via Bearer token)
  app.get('/api/media/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const assetId = String(req.params.id ?? '');
      if (!/^img-[a-zA-Z0-9-]+$/.test(assetId)) {
        res.status(400).json({ error: 'Invalid asset ID.' });
        return;
      }
      const asset = await getMediaAssetForUser(uid, assetId);
      if (!asset) {
        res.status(404).json({ error: 'Image not found.' });
        return;
      }
      const buf = Buffer.from(asset.dataBase64, 'base64');
      res.setHeader('Content-Type', asset.mimeType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'private, max-age=3600');
      res.send(buf);
    } catch (error: unknown) {
      console.error('GET /api/media/:id error:', error);
      res.status(500).json({ error: 'Unable to retrieve image.' });
    }
  });

  // Permanently delete authenticated user's cloud data across all tables
  app.delete('/api/account', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      await deleteUserAccountData(uid);
      const listeners = sseClientsByUid.get(uid);
      if (listeners) {
        for (const client of listeners) {
          try {
            client.end();
          } catch {
            // ignore
          }
        }
        sseClientsByUid.delete(uid);
      }
      res.json({ ok: true });
    } catch (error: unknown) {
      console.error('DELETE /api/account error:', error);
      res.status(500).json({ error: 'Unable to complete account deletion right now.' });
    }
  });

  // Return JSON 404 for unmatched /api routes instead of falling through to SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // Static / Vite middleware mounting
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`My Dream Planner server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
