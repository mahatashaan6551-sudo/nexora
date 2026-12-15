import express from 'express';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { processGeminiRequest } from './api/_geminiHandler';

dotenv.config();

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Allow native Capacitor / Android WebView origins to reach /api/gemini
  app.use('/api', (_req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    next();
  });

  app.options('/api/gemini', (_req, res) => {
    res.status(204).end();
  });

  app.post('/api/gemini', async (req, res) => {
    const result = await processGeminiRequest(req.body || {});
    res.status(result.status).json(result.payload);
  });

  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });

  app.use(vite.middlewares);

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NEXORA full-stack server running on http://localhost:${PORT}`);
  });
}

startServer();
