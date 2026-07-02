// src/environments/environment.development.ts  (LOCAL dev — used via
// fileReplacements in the development build configuration)
//
// Locally the backend is NOT same-origin (it's a separate Spring Boot
// service on its own port), so we keep apiBaseUrl relative and let the
// dev-server proxy (proxy.conf.json) forward /api to the backend. That way
// application code NEVER branches on environment — it always calls '/api'.

export const environment = {
  production: false,

  // Same relative path as deployed — proxy.conf.json handles the hop to
  // the real backend (local Spring Boot, or a deployed DEV backend).
  apiBaseUrl: '/api',

  federationManifestUrl: '/assets/federation.manifest.json',
};
