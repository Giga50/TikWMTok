
'use strict';

const BASE = 'https://api.keyapi.ai';

function fail(message, status) {
  const e = new Error(message);
  e.status = status;
  return e;
}

async function fetchRecommended({ region = 'US', pullType = 0 } = {}) {
  const token = process.env.KEYAPI_TOKEN;
  if (!token) throw fail('KEYAPI_TOKEN is not set', 500);

  const url =
    `${BASE}/v1/tiktok/video/recommended` +
    `?region=${encodeURIComponent(region)}&pull_type=${encodeURIComponent(pullType)}`;

  let res;

  try {
    res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json'
      },
      signal: AbortSignal.timeout(15000)
    });
  } catch (err) {
    throw fail(
      err?.name === 'TimeoutError'
        ? 'KeyAPI timeout'
        : 'KeyAPI network error',
      504
    );
  }

  const contentType = res.headers.get('content-type') || 'unknown';
  const body = await res.text();

  if (!res.ok) {
    throw fail(`KeyAPI HTTP ${res.status}`, res.status === 429 ? 429 : 502);
  }

  try {
    return JSON.parse(body);
  } catch {
    const preview = body
      .slice(0, 120)
      .replace(/[\r\n\t]+/g, ' ')
      .replace(/Bearer\s+\S+/gi, 'Bearer [hidden]')
      .replace(/[\x00-\x1F\x7F]/g, '');

    console.log('[KeyAPI] Invalid JSON');
    console.log('[KeyAPI] Content-Type:', contentType);
    console.log('[KeyAPI] Response preview:', preview);

    throw fail(
      `KeyAPI non-JSON response. Content-Type: ${contentType}`,
      502
    );
  }
}

function safeKey(k) {
  return /^[A-Za-z_][A-Za-z0-9_]{0,39}$/.test(k) ? k : '<key>';
}

function shapeOf(v, depth = 0) {
  if (v === null) return 'null';

  if (Array.isArray(v)) {
    if (depth >= 5) return `array(${v.length})`;
    return {
      array: v.length,
      first: v.length ? shapeOf(v[0], depth + 1) : null
    };
  }

  if (typeof v === 'string') {
    return /^https?:\/\//i.test(v) ? 'string(url)' : 'string';
  }

  if (typeof v === 'object') {
    if (depth >= 5) return 'object';

    const keys = Object.keys(v);
    const out = {};

    for (const k of keys.slice(0, 30)) {
      out[safeKey(k)] = shapeOf(v[k], depth + 1);
    }

    return out;
  }

  return typeof v;
}

async function runProbe() {
  try {
    const data = await fetchRecommended();
    console.log('[probe] shape:', JSON.stringify(shapeOf(data), null, 1));
  } catch (e) {
    console.log('[probe] failed:', e.message, e.status || '');
  }
}

module.exports = { fetchRecommended, runProbe };
