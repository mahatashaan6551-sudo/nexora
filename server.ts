import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { processGeminiRequest, streamGeminiResponse } from './api/_geminiHandler';

dotenv.config();

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Health check endpoint for Cloud Run / publishing readiness
  app.get('/api/health', (_req, res) => {
    res.status(200).json({ ok: true, service: 'nexora' });
  });

  // Allow native Capacitor / Android WebView origins to reach /api/gemini
  app.use('/api', (_req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    next();
  });

  app.options('/api/gemini', (_req, res) => {
    res.status(204).end();
  });

  app.post('/api/gemini', async (req, res) => {
    const body = req.body || {};
    if (body.stream === true) {
      await streamGeminiResponse(body, res);
      return;
    }
    const result = await processGeminiRequest(body);
    res.status(result.status).json(result.payload);
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const isDevEntry = process.argv[1]?.endsWith('server.ts');
  const isProd = process.env.NODE_ENV === 'production' || (!isDevEntry && fs.existsSync(distIndex));

  if (isProd && fs.existsSync(distIndex)) {
    // Serve pre-built static assets fast in published production mode
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        return next();
      }
      res.sendFile(distIndex);
    });
  } else {
    // Dynamic import keeps vite dev server out of production server.js boot path
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `NEXORA server running on http://0.0.0.0:${PORT} (${isProd ? 'production-static' : 'vite-dev'})`
    );
  });
}

startServer();
