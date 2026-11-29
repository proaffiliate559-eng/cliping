// Netlify function: POST /api/notify-order (see redirect in netlify.toml)
const { send } = require('../../api/_whatsapp.js');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: JSON.stringify({ ok: false, error: 'POST only' }) };
  try {
    const result = await send(JSON.parse(event.body || '{}'));
    return { statusCode: result.ok || result.skipped ? 200 : 502, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(result) };
  } catch (e) {
    return { statusCode: 400, body: JSON.stringify({ ok: false, error: e.message }) };
  }
};
