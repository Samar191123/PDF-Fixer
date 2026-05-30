/**
 * api/remediate.js
 * Vercel serverless function — keeps your Anthropic API key secret on the server.
 * The browser never sees the key; it only calls /api/remediate.
 */

export const config = {
  maxDuration: 60, // seconds — PDF analysis can take a moment
};

export default async function handler(req, res) {
  // Only allow POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Pick up the key: server env var first, then a user-supplied key from header
  const apiKey =
    process.env.ANTHROPIC_API_KEY ||
    req.headers['x-user-api-key'];

  if (!apiKey) {
    return res.status(401).json({
      error: 'No API key available. Set ANTHROPIC_API_KEY in Vercel environment variables, or supply your own key in the app settings.'
    });
  }

  try {
    const body = req.body;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json(data);
    }

    return res.status(200).json(data);
  } catch (err) {
    console.error('Proxy error:', err);
    return res.status(500).json({ error: 'Internal server error', details: err.message });
  }
}
