// Vercel serverless function: POST /api/notify-order
const { send } = require('./_whatsapp.js');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const result = await send(body);
    res.status(result.ok || result.skipped ? 200 : 502).json(result);
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
};
