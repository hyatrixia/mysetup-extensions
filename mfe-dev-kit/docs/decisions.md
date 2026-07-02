# Decision Log

Short ADR-style record. Newest first. Amend via PR like the manifesto.

## D6 — Enterprise base image, single-stage Docker (2026-07)
**Decision:** Use the enterprise Tomcat base image verbatim. The pipeline builds `dist/` (with `--base-href`); the image only copies it to `webapps/<context_root>`. Per-app Dockerfile difference limited to the hardcoded app name in the COPY line.
**Rejected:** Multi-stage build inside Docker (redundant — CI already has node + cache), custom web.xml (base image patches `.mjs` MIME globally).

## D5 — Single-segment route paths, context root = app name (2026-07)
**Decision:** Shell at `/` (`context_root=ROOT`); each remote at `/<app>` (`context_root=<app>`). Plain Tomcat webapp dirs — no `#`-mapped nested contexts, no HAProxy rewrite-target annotation. Pipeline gains one param, `context-root`, set per release branch alongside `context`; it must always equal the app's helm `route.path` segment.
**Rejected:** Nested `/mfe/<app>` paths (require `#` dirs or rewrite annotation — more moving parts for no benefit).

## D4 — Same-origin via shared route host, path-based OpenShift routing (2026-07)
**Decision:** All apps + backend share ONE route host per environment; Routes differ only by `path`. Consequences we rely on: no CORS anywhere, one SSO session (no re-login between modules), federation manifest uses relative paths (`/orders/remoteEntry.json`), `apiBaseUrl` is `/api` in every environment.
**Constraint:** TLS termination/cert identical across all Routes sharing the host. Angular client-side routes must not collide with `/<app>` names or `/api`.

## D3 — OPEN: Angular routing mode (hash vs path) — decide before pilot
Hash-based routing works with the enterprise image as-is (refresh always hits index.html; no SPA fallback needed). Path-based routing has cleaner URLs but 404s on deep-link refresh unless the optional `templates/tomcat/` RewriteValve files are added to each image. One decision for ALL apps; record the outcome here and update the add-remote-app skill trigger accordingly.

## D2 — Backend is a separate service, same origin (standing)
Frontend repo never builds/runs the backend. App code always calls `/api`; locally the dev-server proxy (`proxy.conf.json`) forwards to a local Spring Boot (default :8081) or a deployed DEV backend — zero code branching.

## D1 — Libs are source, versioned by commit; apps are sovereign (standing)
See manifesto R1/R3. Recorded here for completeness: no packaged libs, no per-app dependency versions, apps never import apps, runtime composition only via Native Federation from the shell.
