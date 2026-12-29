#!/usr/bin/env node
'use strict';

// Production-safe smoke checks. This script only sends GET requests; it does not
// create users, alter routers, generate vouchers, or write to the database.
const base = (process.env.BASE_URL || 'http://127.0.0.1:3000').replace(/\\/$/, '');
const requireMongo = process.env.REQUIRE_MONGODB === '1';
const timeoutMs = Number(process.env.SMOKE_TIMEOUT_MS || 12000);

async function check(path, validate = () => true) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(base + path, { signal: controller.signal, redirect: 'manual' });
    const body = await response.text();
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    if (!validate(response, body)) throw new Error('response validation failed');
    console.log(`PASS ${path} (${response.status})`);
    return { response, body };
  } catch (error) {
    console.error(`FAIL ${path}: ${error.message}`);
    process.exitCode = 1;
    return null;
  } finally {
    clearTimeout(timer);
  }
}

(async () => {
  console.log(`Hotspot Link smoke test → ${base}`);
  await check('/', (_r, body) => /Hotspot|dashboard|app-sidebar/i.test(body));
  await check('/login.html', (_r, body) => /login|Hotspot|auth/i.test(body));
  await check('/portal.html', (_r, body) => /portal|voucher|package/i.test(body));
  await check('/api/health', (r, body) => {
    let data;
    try { data = JSON.parse(body); } catch { return false; }
    if (!data.ok || !['MongoDB', 'Local'].includes(data.db)) return false;
    if (requireMongo && data.db !== 'MongoDB') {
      console.error('MongoDB is required, but the server reports Local storage.');
      return false;
    }
    return true;
  });
  if (process.exitCode) {
    console.error('Smoke test failed. Review the Render logs and environment variables.');
  } else {
    console.log('All smoke checks passed.');
  }
})();
