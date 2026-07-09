#!/usr/bin/env node
// =============================================================================
// add-remote.js — Scaffold a new Angular MFE remote app
// Usage: npm run add-remote -- <name> "<description>"
// Example: npm run add-remote -- surveys "Survey event type management"
// =============================================================================

const fs   = require('fs');
const path = require('path');

// ─── Args ─────────────────────────────────────────────────────────────────────
const [name, description = `${name} remote app`] = process.argv.slice(2);

if (!name) {
  console.error('Usage: npm run add-remote -- <name> "<description>"');
  process.exit(1);
}
if (!/^[a-z][a-z0-9-]*$/.test(name)) {
  console.error('Name must be lowercase kebab-case, e.g. "my-remote"');
  process.exit(1);
}

// ─── Constants ────────────────────────────────────────────────────────────────
const ROOT     = path.join(__dirname, '..');
const APP_DIR  = path.join(ROOT, 'projects', name);
const PORT_START = 20001;

// Auto-assign the next available port
function getNextPort() {
  const angularJson = readJson(path.join(ROOT, 'angular.json'));
  const usedPorts = new Set();
  for (const proj of Object.values(angularJson.projects || {})) {
    const port = proj?.architect?.serve?.options?.port;
    if (port) usedPorts.add(port);
  }
  let port = PORT_START;
  while (usedPorts.has(port)) port++;
  return port;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function write(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content);
  console.log('  created:', path.relative(ROOT, filePath));
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJson(filePath, obj) {
  fs.writeFileSync(filePath, JSON.stringify(obj, null, 2) + '\n');
  console.log('  updated:', path.relative(ROOT, filePath));
}

if (fs.existsSync(APP_DIR)) {
  console.error(`Error: projects/${name} already exists.`);
  process.exit(1);
}

const PORT = getNextPort();

console.log(`\nScaffolding remote: ${name} (port ${PORT})\n`);

// ─── 1. main.ts ───────────────────────────────────────────────────────────────
write(path.join(APP_DIR, 'src', 'main.ts'), `
import { initFederation } from '@angular-architects/native-federation';
import { environment }    from './environments/environment';

const manifest = environment.production
  ? '/${name}/remote/remoteEntry.json'
  : 'http://localhost:${PORT}/${name}/remote/remoteEntry.json';

initFederation({ '${name}': manifest })
  .catch(err => console.error(err))
  .then(() => import('./bootstrap'));
`.trimStart());

// ─── 2. bootstrap.ts ─────────────────────────────────────────────────────────
write(path.join(APP_DIR, 'src', 'bootstrap.ts'), `
import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent }         from './app/app.component';
import { appConfig }            from './app/app.config';

bootstrapApplication(AppComponent, appConfig)
  .catch(err => console.error(err));
`.trimStart());

// ─── 3. app.config.ts ────────────────────────────────────────────────────────
write(path.join(APP_DIR, 'src', 'app', 'app.config.ts'), `
import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter }                                  from '@angular/router';
import { provideHttpClient, withInterceptors }            from '@angular/common/http';
import { authInterceptor }                               from '@myorg/auth';
import { routes }                                        from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),
  ],
};
`.trimStart());

// ─── 4. app.component.ts ─────────────────────────────────────────────────────
write(path.join(APP_DIR, 'src', 'app', 'app.component.ts'), `
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
export class AppComponent {}
`.trimStart());

// ─── 5. app.routes.ts ────────────────────────────────────────────────────────
write(path.join(APP_DIR, 'src', 'app', 'app.routes.ts'), `
import { Routes } from '@angular/router';
import { REMOTE_ROUTES } from './remote-entry/entry.routes';

// Standalone dev wrapper — used when running this remote without the host-app.
// The host-app imports REMOTE_ROUTES directly, not this file.
export const routes: Routes = [
  { path: '${name}', children: REMOTE_ROUTES },
  { path: '', redirectTo: '${name}', pathMatch: 'full' },
];
`.trimStart());

// ─── 6. remote-entry/entry.routes.ts ─────────────────────────────────────────
write(path.join(APP_DIR, 'src', 'app', 'remote-entry', 'entry.routes.ts'), `
import { Routes } from '@angular/router';

export const REMOTE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('../${name}-list/${name}-list.component').then(m => m.${toPascal(name)}ListComponent),
  },
];
`.trimStart());

// ─── 7. list component ───────────────────────────────────────────────────────
write(path.join(APP_DIR, 'src', 'app', `${name}-list`, `${name}-list.component.ts`), `
import { Component, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-${name}-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<h2>${toPascal(name)}</h2><p>Feature coming soon.</p>',
})
export class ${toPascal(name)}ListComponent {}
`.trimStart());

// ─── 8. index.html ───────────────────────────────────────────────────────────
write(path.join(APP_DIR, 'src', 'index.html'), `
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${toPascal(name)}</title>
  <base href="/${name}/remote/">
</head>
<body>
  <app-root></app-root>
</body>
</html>
`.trimStart());

// ─── 9. web.xml (SPA fallback for Tomcat) ────────────────────────────────────
write(path.join(APP_DIR, 'src', 'web.xml'), `
<?xml version="1.0" encoding="UTF-8"?>
<web-app xmlns="https://jakarta.ee/xml/ns/jakartaee"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="https://jakarta.ee/xml/ns/jakartaee
           https://jakarta.ee/xml/ns/jakartaee/web-app_5_0.xsd"
         version="5.0">
  <error-page>
    <error-code>404</error-code>
    <location>/index.html</location>
  </error-page>
</web-app>
`.trimStart());

// ─── 10. Environment files ────────────────────────────────────────────────────
write(path.join(APP_DIR, 'src', 'environments', 'environment.ts'), `
export const environment = {
  production: false,
  apiBase: '/api',
};
`.trimStart());

write(path.join(APP_DIR, 'src', 'environments', 'environment.prod.ts'), `
export const environment = {
  production: true,
  apiBase: '/api',
};
`.trimStart());

// ─── 11. proxy.conf.json ─────────────────────────────────────────────────────
write(path.join(APP_DIR, 'proxy.conf.json'), JSON.stringify({
  '/api': {
    target: 'http://localhost:8080',
    secure: false,
    changeOrigin: true,
  },
}, null, 2) + '\n');

// ─── 12. federation.config.mjs ────────────────────────────────────────────────
write(path.join(APP_DIR, 'federation.config.mjs'), `
import { withNativeFederation, shareAll } from '@angular-architects/native-federation/config';

export default withNativeFederation({
  name: '${name}',
  exposes: {
    './routes': './src/app/remote-entry/entry.routes.ts',
  },
  shared: {
    ...shareAll({
      singleton: true,
      strictVersion: false,
      requiredVersion: 'auto',
      includeSecondaries: false,
    }),
  },
  skip: [
    'rxjs/ajax', 'rxjs/fetch', 'rxjs/testing', 'rxjs/webSocket',
    '@angular/animations/browser',
    '@angular/common/http/testing',
    '@angular/core/testing',
    '@angular/platform-browser/testing',
    '@angular/platform-browser-dynamic/testing',
    '@angular/router/testing',
  ],
});
`.trimStart());

// ─── 13. tsconfig files ───────────────────────────────────────────────────────
write(path.join(APP_DIR, 'tsconfig.json'), JSON.stringify({
  extends: '../../tsconfig.base.json',
  compilerOptions: { outDir: '../../out-tsc', sourceMap: true, declaration: false, moduleResolution: 'bundler' },
  include: ['src/**/*.ts'],
}, null, 2) + '\n');

write(path.join(APP_DIR, 'tsconfig.app.json'), JSON.stringify({
  extends: './tsconfig.json',
  compilerOptions: { outDir: '../../out-tsc/app', types: [] },
  files: ['src/main.ts'],
  include: ['src/**/*.d.ts'],
}, null, 2) + '\n');

write(path.join(APP_DIR, 'tsconfig.spec.json'), JSON.stringify({
  extends: './tsconfig.json',
  compilerOptions: { outDir: '../../out-tsc/spec', types: ['jest'] },
  include: ['src/**/*.spec.ts', 'src/**/*.d.ts'],
}, null, 2) + '\n');

// ─── 14. Dockerfile ───────────────────────────────────────────────────────────
write(path.join(APP_DIR, 'Dockerfile'), `
FROM enterprise-registry.internal/tomcat:10.1-jre21
ARG CONTEXT_ROOT=${name}/remote
COPY dist/${name}/ /usr/local/tomcat/webapps/\${CONTEXT_ROOT}/
COPY src/web.xml   /usr/local/tomcat/webapps/\${CONTEXT_ROOT}/WEB-INF/web.xml
RUN rm -rf /usr/local/tomcat/webapps/examples \\
           /usr/local/tomcat/webapps/docs \\
           /usr/local/tomcat/webapps/host-manager \\
           /usr/local/tomcat/webapps/manager
EXPOSE 8080
`.trimStart());

// ─── 15. Helm chart ───────────────────────────────────────────────────────────
write(path.join(APP_DIR, 'helm', 'Chart.yaml'), `
apiVersion: v2
name: mfe-app
description: ${description}
type: application
version: 0.1.0
`.trimStart());

write(path.join(APP_DIR, 'helm', 'values.yaml'), `
appName: ${name}
contextRoot: ${name}/remote

image:
  repository: enterprise-registry.internal/myorg
  tag: "latest"

replicaCount: 1
service:
  port: 8080
resources:
  requests:
    memory: "256Mi"
    cpu: "100m"
  limits:
    memory: "512Mi"
    cpu: "500m"
route:
  host: app.example.com
  path: /${name}/remote
  tls:
    termination: edge
`.trimStart());

// Helm templates — identical for all apps
const deploymentYaml = `
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ .Values.appName }}
  labels:
    app: {{ .Values.appName }}
spec:
  replicas: {{ .Values.replicaCount }}
  selector:
    matchLabels:
      app: {{ .Values.appName }}
  template:
    metadata:
      labels:
        app: {{ .Values.appName }}
    spec:
      containers:
        - name: {{ .Values.appName }}
          image: "{{ .Values.image.repository }}/{{ .Values.appName }}:{{ .Values.image.tag }}"
          ports:
            - containerPort: {{ .Values.service.port }}
          resources:
            {{- toYaml .Values.resources | nindent 12 }}
`.trimStart();

const serviceYaml = `
apiVersion: v1
kind: Service
metadata:
  name: {{ .Values.appName }}-svc
spec:
  selector:
    app: {{ .Values.appName }}
  ports:
    - port: {{ .Values.service.port }}
      targetPort: {{ .Values.service.port }}
`.trimStart();

const routeYaml = `
apiVersion: route.openshift.io/v1
kind: Route
metadata:
  name: {{ .Values.appName }}
spec:
  host: {{ .Values.route.host }}
  {{- if .Values.route.path }}
  path: {{ .Values.route.path }}
  {{- end }}
  to:
    kind: Service
    name: {{ .Values.appName }}-svc
    weight: 100
  port:
    targetPort: {{ .Values.service.port }}
  tls:
    termination: {{ .Values.route.tls.termination }}
    insecureEdgeTerminationPolicy: Redirect
`.trimStart();

write(path.join(APP_DIR, 'helm', 'templates', 'deployment.yaml'), deploymentYaml);
write(path.join(APP_DIR, 'helm', 'templates', 'service.yaml'),    serviceYaml);
write(path.join(APP_DIR, 'helm', 'templates', 'route.yaml'),      routeYaml);

// ─── 16. Jest config ──────────────────────────────────────────────────────────
write(path.join(APP_DIR, 'jest.config.ts'), `
import type { Config } from 'jest';

const config: Config = {
  displayName: '${name}',
  preset:      '../../jest.preset.js',
  setupFilesAfterEach: ['<rootDir>/src/test-setup.ts'],
  coverageDirectory: '../../coverage/${name}',
};

export default config;
`.trimStart());

write(path.join(APP_DIR, 'src', 'test-setup.ts'), `
import 'jest-preset-angular/setup-jest';
`.trimStart());

// ─── 17. Update angular.json ──────────────────────────────────────────────────
const angularJsonPath = path.join(ROOT, 'angular.json');
if (fs.existsSync(angularJsonPath)) {
  const a = readJson(angularJsonPath);
  a.projects[name] = {
    projectType: 'application',
    root:        `projects/${name}`,
    sourceRoot:  `projects/${name}/src`,
    prefix: 'app',
    architect: {
      build: {
        builder: '@angular-devkit/build-angular:application',
        options: {
          outputPath: `dist/${name}`,
          index:      `projects/${name}/src/index.html`,
          browser:    `projects/${name}/src/main.ts`,
          polyfills:  ['zone.js'],
          tsConfig:   `projects/${name}/tsconfig.app.json`,
          baseHref:   `/${name}/remote/`,
          assets: [{ glob: '**/*', input: `projects/${name}/public`, output: '/' }],
          styles: [], scripts: [],
          fileReplacements: [{
            replace: `projects/${name}/src/environments/environment.ts`,
            with:    `projects/${name}/src/environments/environment.prod.ts`,
          }],
        },
        configurations: {
          production: {
            outputHashing: 'all',
            budgets: [
              { type: 'initial',           maximumWarning: '1MB',  maximumError: '2MB' },
              { type: 'anyComponentStyle', maximumWarning: '4kB',  maximumError: '8kB' },
            ],
          },
          local: { optimization: false, extractLicenses: false, sourceMap: true, fileReplacements: [] },
        },
        defaultConfiguration: 'production',
      },
      serve: {
        builder: '@angular-devkit/build-angular:dev-server',
        options: { port: PORT, servePath: `/${name}/remote/`, proxyConfig: `projects/${name}/proxy.conf.json` },
        configurations: {
          production: { buildTarget: `${name}:build:production` },
          local:      { buildTarget: `${name}:build:local` },
        },
        defaultConfiguration: 'local',
      },
      lint: {
        builder: '@angular-eslint/builder:lint',
        options: {
          lintFilePatterns: [`projects/${name}/**/*.ts`, `projects/${name}/**/*.html`],
        },
      },
      test: {
        builder: '@angular-devkit/build-angular:jest',
        options: {
          tsConfig: `projects/${name}/tsconfig.spec.json`,
          setupFilesAfterEach: [`projects/${name}/src/test-setup.ts`],
        },
      },
    },
  };
  writeJson(angularJsonPath, a);
}

// ─── 18. Update package.json ──────────────────────────────────────────────────
const pkgPath = path.join(ROOT, 'package.json');
if (fs.existsSync(pkgPath)) {
  const pkg = readJson(pkgPath);
  pkg.scripts = pkg.scripts || {};
  pkg.scripts[`serve:${name}`]  = `ng serve ${name} --configuration=local`;
  pkg.scripts[`build:${name}`]  = `ng build ${name} --configuration=production`;
  pkg.scripts[`test:${name}`]   = `jest --projects projects/${name}/jest.config.ts`;
  // Update serve:all to include new remote
  const serveAll = pkg.scripts['serve:all'] || '';
  if (!serveAll.includes(`serve:${name}`)) {
    pkg.scripts['serve:all'] = serveAll.replace(
      /^concurrently/,
      `concurrently`
    ) + ` "npm run serve:${name}"`;
  }
  writeJson(pkgPath, pkg);
}

// ─── 19. Update federation manifests ─────────────────────────────────────────
const manifestPath      = path.join(ROOT, 'projects', 'host-app', 'public', 'federation.manifest.json');
const manifestLocalPath = path.join(ROOT, 'projects', 'host-app', 'public', 'federation.manifest.local.json');

if (fs.existsSync(manifestPath)) {
  const m = readJson(manifestPath);
  m[name] = `/${name}/remote/remoteEntry.json`;
  writeJson(manifestPath, m);
}

if (fs.existsSync(manifestLocalPath)) {
  const m = readJson(manifestLocalPath);
  m[name] = `http://localhost:${PORT}/${name}/remote/remoteEntry.json`;
  writeJson(manifestLocalPath, m);
}

// ─── 20. Update host-app app.routes.ts ────────────────────────────────────────
const hostRoutesPath = path.join(ROOT, 'projects', 'host-app', 'src', 'app', 'app.routes.ts');
if (fs.existsSync(hostRoutesPath)) {
  let content = fs.readFileSync(hostRoutesPath, 'utf8');
  const newRoute = `  {
    path: '${name}',
    loadChildren: () =>
      loadRemoteModule('${name}', './routes').then(m => m.REMOTE_ROUTES),
  },`;
  // Insert before the wildcard/redirect routes at the end
  content = content.replace(
    /(\s*\{\s*path:\s*''\s*,.*\}[^}]*\}[^;]*;?\s*)$/s,
    `\n${newRoute}\n$1`
  );
  if (!content.includes(`path: '${name}'`)) {
    // Fallback: append before closing bracket
    content = content.replace(/(\];)/, `${newRoute}\n$1`);
  }
  fs.writeFileSync(hostRoutesPath, content);
  console.log('  updated: projects/host-app/src/app/app.routes.ts');
}

// ─── 21. Update ESLint boundary zones ─────────────────────────────────────────
const eslintPath = path.join(ROOT, '.eslintrc.json');
if (fs.existsSync(eslintPath)) {
  try {
    const eslint = readJson(eslintPath);
    const override = eslint.overrides?.find(o => o.files?.includes('*.ts'));
    const noRestrictedPaths = override?.rules?.['import/no-restricted-paths'];
    if (noRestrictedPaths && Array.isArray(noRestrictedPaths[1]?.zones)) {
      const zones = noRestrictedPaths[1].zones;
      // Add zone for new remote (cannot import from any other app)
      zones.push({
        target: `projects/${name}`,
        from: zones.map(z => z.target).filter(t => t !== `projects/${name}`),
        message: 'Remotes must not import from other remotes. Use @myorg/event-bus or URL params.',
      });
      // Add new remote to from[] of all existing remote zones
      zones.forEach(z => {
        if (z.target !== `projects/${name}` && !z.from.includes(`projects/${name}`)) {
          z.from.push(`projects/${name}`);
        }
      });
      writeJson(eslintPath, eslint);
    } else {
      console.log('  ⚠  Could not auto-update .eslintrc.json boundary rules — update manually.');
    }
  } catch {
    console.log('  ⚠  .eslintrc.json parse error — update boundary rules manually.');
  }
}

// ─── Done ─────────────────────────────────────────────────────────────────────
console.log(`
✅  Remote "${name}" scaffolded.

Port:          ${PORT}
Asset path:    /${name}/remote/
Angular route: /${name}  (added to host-app's app.routes.ts)

Next steps:
  1. Build your features in:
       projects/${name}/src/app/remote-entry/
  2. Serve locally:
       npm run serve:host-app    (port 20000)
       npm run serve:${name}   (port ${PORT})
     Then open http://localhost:20000/${name}
  3. Commit and create release branch:
       git add -A
       git commit -m "feat: add ${name} remote"
       git push
       git checkout -b release/${name}
       git push -u origin release/${name}
     Org Tekton auto-fires on push to release/${name}.
  4. See PORTS.md for the full port registry.
`);

// ─── Utilities ────────────────────────────────────────────────────────────────
function toPascal(kebab) {
  return kebab.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join('');
}
