// federation.config.js — REMOTE. Replace __APP_NAME__.
const { withNativeFederation, shareAll } = require('@angular-architects/native-federation/config');

module.exports = withNativeFederation({
  name: '__APP_NAME__',
  exposes: {
    // Contract: every remote exposes exactly './Routes'.
    './Routes': './apps/__APP_NAME__/src/app/app.routes.ts',
  },
  shared: {
    ...shareAll({ singleton: true, strictVersion: true, requiredVersion: 'auto' }),
  },
  skip: ['rxjs/ajax', 'rxjs/fetch', 'rxjs/internal', 'rxjs/testing', 'rxjs/webSocket'],
});
