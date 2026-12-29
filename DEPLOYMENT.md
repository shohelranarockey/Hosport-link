# Hotspot Link — deployment and preservation guide

This guide applies to the existing Express + MongoDB application. It is intentionally
non-destructive: it does not require a database reset, collection rename, schema
migration, or replacement of `server.js`.

## Existing architecture

- Runtime: Node.js + Express (`npm start` → `node server.js`).
- Database: MongoDB database `hotspotlink`, collection `store`.
- Static web application: `public/index.html`, `public/login.html`, and
  `public/portal.html`.
- Router agent: existing heartbeat, installer-token, install-status and agent-script
  endpoints. Keep the current RID and router secret values.
- Tenant data: existing MongoDB documents keyed by `index`, tenant UID and image UID.
  Do not delete or recreate these documents during deployment.

## Render configuration

- Build command: `npm install`
- Start command: `npm start`
- Health endpoint: `/api/health`

Set these environment variables in the Render service dashboard:

| Variable | Purpose |
| --- | --- |
| `MONGO_URI` | MongoDB Atlas connection string for the existing project |
| `AUTH_SECRET` | Long, random, private signing secret for user sessions |
| `FAS_KEY` | Private key used by the existing captive-portal/FAS integration |
| `NODE_ENV` | Set to `production` |

Do not put real credentials in GitHub, HTML, screenshots, or support messages.
Do not rotate `AUTH_SECRET` casually: changing it invalidates existing login tokens.
Do not rotate `FAS_KEY` without updating the router/FAS configuration that uses it.

## MongoDB preservation checklist

1. Keep the current Atlas cluster, database name `hotspotlink`, and collection
   `store`.
2. Confirm the database user has read/write access to that database.
3. Confirm Atlas network access permits the Render service's outbound connection.
4. Deploy and open `/api/health`. A production deployment should report
   `{"ok":true,"db":"MongoDB",...}`.
5. If it reports `"db":"Local"`, stop and inspect Render logs and the MongoDB URI.
   The current server can fall back to local file storage when Atlas is unavailable;
   do not treat a healthy HTTP response as proof that Atlas is connected.
6. Take an Atlas backup/snapshot before any future schema or data migration.

No database migration is included in this UI/readiness change.

## Read-only smoke test

After starting the service locally:

```bash
npm install
npm start
```

In another terminal:

```bash
npm run test:smoke
```

Against the deployed service:

```bash
BASE_URL=https://YOUR-SERVICE.onrender.com REQUIRE_MONGODB=1 npm run test:smoke
```

The smoke test only sends GET requests to the public dashboard, login page, portal
page, and health endpoint. It does not create test accounts or modify production data.
It requires Node.js 18+ (built-in `fetch`).

## Release safety

- Deploy a branch/preview first and review it on mobile and desktop.
- Test login and signup using a dedicated test account, not the Super Admin account.
- Verify router heartbeat and voucher generation with a test router before announcing
  the release.
- Verify payment callbacks in the gateway's sandbox before enabling live payments.
- Confirm the health endpoint reports MongoDB before relying on persistent tenant data.
- Keep the current `server.js` and existing MongoDB documents unchanged unless a
  separately reviewed backend migration is explicitly approved.
