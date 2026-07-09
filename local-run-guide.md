# Local Development Run Guide

> How to run the micro-frontend workspace locally, switch between modes, and verify federation is working.

---

## Prerequisites

- `npm ci` run at repo root
- Backend running at `http://localhost:8080` (or proxy target configured)
- All ports 20000–20003 free

---

## Port assignments

| App | Port | URL |
|---|---|---|
| `host-app` | **20000** | http://localhost:20000 |
| `meetings` | **20001** | http://localhost:20001/meetings/remote/ |
| `reporting` | **20002** | http://localhost:20002/reporting/remote/ |
| `admin` | **20003** | http://localhost:20003/admin/remote/ |

---

## Run options

### Option 1 — Host-app + one remote (most common)

```bash
# Terminal 1
npm run serve:host-app   # http://localhost:20000

# Terminal 2
npm run serve:meetings   # http://localhost:20001/meetings/remote/

# Open http://localhost:20000/meetings
```

### Option 2 — All apps simultaneously

```bash
npm run serve:all
# Uses concurrently — colour-coded output per app
# host-app=20000, meetings=20001, reporting=20002, admin=20003
```

### Option 3 — Standalone remote (fastest iteration)

```bash
npm run serve:meetings
# Open http://localhost:20001/meetings
# No host-app needed — remote has its own bootstrap for dev
```

Use standalone when working on a feature within a single remote. Use host-app + remote when testing federation loading or cross-remote navigation.

### Option 4 — Host-app only

```bash
npm run serve:host-app
# Remotes won't load (no remoteEntry available), but host-app shell is functional
# Useful for working on layout, auth, or routing in the host-app
```

---

## How manifest selection works

`main.ts` uses the `environment.production` flag to pick the manifest:

```typescript
import { environment } from './environments/environment';

const manifest = environment.production
  ? '/federation.manifest.json'           // relative paths — for deployed environments
  : '/federation.manifest.local.json';    // localhost URLs — for local dev

initFederation(manifest)
  .catch(err => console.error(err))
  .then(() => import('./bootstrap'));
```

`environment.production` is `false` when running `ng serve` (uses `environment.ts`).
`environment.production` is `true` in all `ng build --configuration=production` outputs (uses `environment.prod.ts` via `fileReplacements`).

There is no hostname check. There is no third environment file.

---

## Environment files (two only)

```typescript
// projects/<name>/src/environments/environment.ts  — local dev
export const environment = {
  production: false,
  apiBase: '/api',   // proxied by dev server
};
```

```typescript
// projects/<name>/src/environments/environment.prod.ts  — deployed (all envs)
export const environment = {
  production: true,
  apiBase: '/api',   // same-origin, no proxy needed
};
```

Deploy-time config differences (e.g. feature flags, environment name) come from backend API or Helm ConfigMaps — not from Angular environment files.

---

## Proxy config

Each remote and the host-app has a `proxy.conf.json` that forwards `/api` to the local backend:

```json
{
  "/api": {
    "target": "http://localhost:8080",
    "secure": false,
    "changeOrigin": true
  }
}
```

This is wired in `angular.json` serve options:
```json
"proxyConfig": "projects/<name>/proxy.conf.json"
```

You do not need to change this unless the backend port changes.

---

## Verifying federation works locally

```bash
# 1. Start host-app and meetings
npm run serve:host-app
npm run serve:meetings

# 2. Confirm remoteEntry is reachable
curl http://localhost:20001/meetings/remote/remoteEntry.json
# Should return JSON (the import map). If 404, check angular.json servePath.

# 3. Open browser → http://localhost:20000/meetings
# DevTools → Network tab → filter "remoteEntry"
# Should see: GET http://localhost:20001/meetings/remote/remoteEntry.json  200
```

---

## Troubleshooting

**remoteEntry.json returns 404:**
Check that `servePath` is set in `angular.json` serve options for the remote:
```json
"serve": {
  "options": {
    "port": 20001,
    "servePath": "/meetings/remote/"
  }
}
```

**Federation manifest shows wrong URLs:**
Check `projects/host-app/public/federation.manifest.local.json`. Ports must match the assigned ports in `angular.json`.

**API calls return 404 or CORS error:**
The proxy only works when the dev server is running. Confirm backend is on port 8080. Check `proxy.conf.json` target.

**Changes in a remote not reflected after edit:**
HMR works within a single app. After editing remote source, wait for the remote's dev server to rebuild, then hard-refresh the browser (Ctrl+Shift+R / Cmd+Shift+R).

**Port already in use:**
```bash
lsof -i :20001   # find what's using the port
kill -9 <pid>
```
