// federation.config.js — HOST (apps/shell). Copy as-is; only used at build time.
const { withNativeFederation, shareAll } = require('@angular-architects/native-federation/config');

module.exports = withNativeFederation({
  // Hosts expose nothing; remotes are discovered at runtime via
  // /assets/federation.manifest.json (ConfigMap-overridable per environment).
  shared: {
    ...shareAll({ singleton: true, strictVersion: true, requiredVersion: 'auto' }),
  },
  skip: [
    'rxjs/ajax', 'rxjs/fetch', 'rxjs/internal', 'rxjs/testing', 'rxjs/webSocket',
    // add node-only packages that shareAll picks up by mistake
  ],
});
