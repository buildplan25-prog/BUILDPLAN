import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProd = process.env.NODE_ENV === 'production';
const strictFraming = isProd || process.env.STRICT_FRAMING === 'true';
const port = Number(process.env.PORT) || 3000;
const HOST_HEADER_REGEX = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/;

function isLoopbackHost(host: string): boolean {
  const hostname = host.split(':')[0].toLowerCase();
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
}

function buildContentSecurityPolicy(): string {
  const connectSources = [
    "'self'",
    'https://*.googleapis.com',
    'https://*.firebaseio.com',
    'wss://*.firebaseio.com',
    'https://*.firebaseapp.com',
    'https://identitytoolkit.googleapis.com',
    'https://securetoken.googleapis.com',
    'https://firestore.googleapis.com',
  ];
  if (!isProd) {
    connectSources.push('ws://localhost:*', 'ws://127.0.0.1:*');
  }

  const directives = [
    "default-src 'self'",
    "script-src 'self' https://apis.google.com https://www.gstatic.com",
    isProd ? "style-src 'self'" : "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://*.googleusercontent.com",
    "font-src 'self' data:",
    `connect-src ${connectSources.join(' ')}`,
    "frame-src 'self' https://inspired-voice-mc43l.firebaseapp.com https://accounts.google.com https://appleid.apple.com https://login.microsoftonline.com",
    "manifest-src 'self'",
    "worker-src 'self'",
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ];

  if (strictFraming) {
    directives.push("frame-ancestors 'none'");
  }
  if (isProd) {
    directives.push('upgrade-insecure-requests');
  }

  return directives.join('; ');
}

function applySecurityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Content-Security-Policy', buildContentSecurityPolicy());
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=()',
  );
  // same-origin-allow-popups is required for OAuth signInWithPopup flows (Google, Apple, Microsoft)
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');

  if (strictFraming) {
    res.setHeader('X-Frame-Options', 'DENY');
  }
  if (isProd) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }

  next();
}

function enforceHttpsRedirect(req: Request, res: Response, next: NextFunction): void {
  const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (!rawHost || !HOST_HEADER_REGEX.test(rawHost) || isLoopbackHost(rawHost)) {
    next();
    return;
  }

  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  const isInsecure = forwardedProto === 'http' || (isProd && !forwardedProto && !req.secure);

  if (isInsecure) {
    const safePath = req.originalUrl.startsWith('/') ? req.originalUrl : '/';
    res.redirect(301, `https://${rawHost}${safePath}`);
    return;
  }

  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(enforceHttpsRedirect);
  app.use(applySecurityHeaders);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  if (isProd) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders(res, filePath) {
          if (filePath.endsWith('.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json');
          } else if (filePath.endsWith('sw.js') || filePath.endsWith('registerSW.js')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );

    const indexHtmlPath = path.join(distDir, 'index.html');
    app.get('*', (_req: Request, res: Response) => {
      if (fs.existsSync(indexHtmlPath)) {
        res.sendFile(indexHtmlPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`BuildMode server listening on http://localhost:${port}`);
  });
}

startServer().catch((err: unknown) => {
  console.error('Failed to start BuildMode server:', err);
  process.exit(1);
});
