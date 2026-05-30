/**
 * local-server.js
 * Minimal Express server that mimics the Vercel serverless function
 * during local development. Run with: node local-server.js
 *
 * The Vite dev server proxies /api/* to this on port 3001.
 * In production, Vercel handles /api/* automatically via api/remediate.js.
 */

import express from 'express';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

// Load .env.local if present
try {
  const envPath = path.join(process.cwd(), '.env.local');
  const lines = readFileSync(envPath, 'utf8').split('\n');
  for (const line of lines) {
    const [key, ...vals] = line.split('=');
    if (key && vals.length) process.env[key.trim()] = vals.join('=').trim();
  }
  console.log('✓ Loaded .env.local');
} catch {
  console.log('ℹ No .env.local found — set ANTHROPIC_API_KEY manually or use the in-app key panel');
}

const app = express();
app.use(express.json({ limit: '50mb' }));

app.post('/api/remediate', async (req, res) => {
  const apiKey = process.env.ANTHROPIC_API_KEY || req.headers['x-user-api-key'];

  if (!apiKey) {
    return res.status(401).json({ error: 'No API key available. Set ANTHROPIC_API_KEY in .env.local or use the in-app key panel.' });
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(req.body),
    });

    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3001, () => {
  console.log('✓ Local API proxy running at http://localhost:3001');
  console.log('  Start Vite with: npm run dev');
});
