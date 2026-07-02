// src/environments/environment.ts  (DEFAULT = deployed build)
//
// Deployed topology: host, remotes, and backend all sit behind the SAME
// origin via OpenShift path-based routing (one routeUrl in helm). So all
// URLs here are RELATIVE — no host, no port, no protocol. This is what
// makes "build once, deploy everywhere" and no-CORS work.
//
// Values that genuinely differ per environment do NOT belong here — they
// come from /assets/env-config.json (ConfigMap) at runtime. Keep this file
// to same-origin paths and static flags only.

export const environment = {
  production: true,

  // Backend is a separate service behind the same origin, path-routed:
  apiBaseUrl: '/api',

  // Federation manifest served from the shell's own origin (host app only):
  federationManifestUrl: '/assets/federation.manifest.json',
};
