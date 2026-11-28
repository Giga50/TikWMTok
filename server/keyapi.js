'use strict';

const BASE = 'https://api.keyapi.ai';
const MAX_DEPTH = 5;
const MAX_KEYS = 30;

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
      err && err.name === 'TimeoutError'
        ? 'KeyAPI timeout'
        : 'KeyAPI network error',
      504
    );
  }

  if (!res.ok) {
    throw fail(`KeyAPI HTTP ${res.status}`, res.status === 429 ? 429 : 502);
  }

  try {
    return await res.json();
  } catch {
    throw fail('KeyAPI returned invalid JSON', 502);
  }
}

function safeKey(k) {
  return /^[A-Za-z_][A-Za-z0-9_]{0,39}$/.test(k) ? k : '<key>';
}

function shapeOf(v, depth = 0) {
  if (v === null) return 'null';

  if (Array.isArray(v)) {
    if (depth >= MAX_DEPTH) return `array(${v.length})`;
    return {
      array: v.length,
      first: v.length ? shapeOf(v[0], depth + 1) : null
    };
  }

  if (typeof v === 'string') {
    return /^https?:\/\//i.test(v) ? 'string(url)' : 'string';
  }

  if (typeof v === 'object') {
    if (depth >= MAX_DEPTH) return 'object';

    const keys = Object.keys(v);
    const out = {};

    for (const k of keys.slice(0, MAX_KEYS)) {
      out[safeKey(k)] = shapeOf(v[k], depth + 1);
    }

    if (keys.length > MAX_KEYS) {
      out['...'] = `+${keys.length - MAX_KEYS} keys`;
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
