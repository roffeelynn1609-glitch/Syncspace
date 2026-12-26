import 'dotenv/config';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import express from 'express';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import { createApiRouter } from './backend/routes/api.ts';
import { attachSocketHandlers } from './backend/socket.ts';

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function buildAllowedOrigins(): Set<string> {
  const origins = new Set<string>([
    `http://localhost:${PORT}`,
    `http://127.0.0.1:${PORT}`,
  ]);
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl) {
    try {
      origins.add(new URL(appUrl).origin);
    } catch {
      // Ignore malformed env value
    }
  }
  return origins;
}

async function startServer(): Promise<void> {
  const app = express();
  const httpServer = http.createServer(app);
  const allowedOrigins = buildAllowedOrigins();

  app.set('trust proxy', 1);

  const corsOriginHandler: cors.CorsOptions['origin'] = (origin, callback) => {
    // Allow same-origin / server-to-server requests with no Origin header
    if (!origin) {
      callback(null, true);
      return;
    }
    if (allowedOrigins.has(origin) || origin.endsWith('.run.app')) {
      callback(null, true);
      return;
    }
    callback(new Error('Origin not permitted by CORS policy.'));
  };

  app.use(
    cors({
      origin: corsOriginHandler,
      credentials: false,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );

  // Baseline security headers (omitting X-Frame-Options so iframe preview works properly).
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '2mb' }));

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: corsOriginHandler,
      methods: ['GET', 'POST'],
      credentials: false,
    },
    maxHttpBufferSize: 2 * 1024 * 1024,
  });

  attachSocketHandlers(io);

  app.use('/api', createApiRouter(() => io));

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const distAssets = path.join(distDir, 'src', 'assets');
    if (fs.existsSync(distAssets)) {
      app.use('/src/assets', express.static(distAssets));
    }
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`SyncSpace server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SyncSpace server:', err);
  process.exit(1);
});
