# OpenShift Routes — How They Work and How to Configure Them

> This guide explains OpenShift routing for the micro-frontend setup specifically.
> Every concept is explained from first principles.

---

## The problem being solved

You have multiple pods, each serving a different Angular app:

```
meetings pod   → port 8080, serves /meetings/remote/...
reporting pod  → port 8080, serves /reporting/remote/...
admin pod      → port 8080, serves /admin/remote/...
host-app pod   → port 8080, serves everything at /
```

All pods need to be reachable from one hostname (`app.example.com`) so the browser sees a single origin. OpenShift Routes solve this: one external hostname, traffic split across pods by URL path.

---

## Key concepts

### Service

A Kubernetes `Service` is a stable internal name that sits in front of your pods. Routes point to Services, not directly to pods.

```
meetings pod (10.0.1.5:8080)
    ↑
meetings-svc (stable name)
    ↑
OpenShift Route (external traffic)
```

### Route (OpenShift-specific)

An OpenShift `Route` maps external traffic to a Service. OpenShift's internal load balancer (HAProxy) reads all Routes and builds routing rules from them.

### Path-based routing

Multiple Routes can share the same `host`. HAProxy picks the Route based on the `path` field — longer paths take priority.

```
Request: GET app.example.com/meetings/remote/remoteEntry.json
  → /meetings/remote  matches (length 16) → meetings-svc
  → /                 matches (length 1)  → would match but loses

Request: GET app.example.com/meetings/123
  → /meetings/remote  does NOT match (/meetings/123 doesn't start with /meetings/remote)
  → /                 matches (catch-all) → host-app-svc
  → host-app serves index.html → Angular Router handles /meetings/123 client-side
```

This is why the URL split works: `/meetings/remote` (asset path) goes to the meetings pod, while `/meetings/123` (user navigation path) goes to the host-app.

### TLS termination

```
Browser ──HTTPS──→ OpenShift HAProxy ──HTTP──→ Pod (Tomcat 8080)
                   [TLS terminated here — edge termination]
```

---

## The Routes you need

### host-app Route (catch-all, no `path` field)

```yaml
apiVersion: route.openshift.io/v1
kind: Route
metadata:
  name: host-app
  namespace: your-namespace
  labels:
    app: host-app
spec:
  host: app.example.com
  to:
    kind: Service
    name: host-app-svc
    weight: 100
  port:
    targetPort: 8080
  tls:
    termination: edge
    insecureEdgeTerminationPolicy: Redirect
```

No `path:` field — this makes it the catch-all.

### Meetings Route

```yaml
apiVersion: route.openshift.io/v1
kind: Route
metadata:
  name: meetings
  namespace: your-namespace
  labels:
    app: meetings
spec:
  host: app.example.com
  path: /meetings/remote
  to:
    kind: Service
    name: meetings-svc
    weight: 100
  port:
    targetPort: 8080
  tls:
    termination: edge
    insecureEdgeTerminationPolicy: Redirect
```

### Reporting Route

```yaml
apiVersion: route.openshift.io/v1
kind: Route
metadata:
  name: reporting
  namespace: your-namespace
  labels:
    app: reporting
spec:
  host: app.example.com
  path: /reporting/remote
  to:
    kind: Service
    name: reporting-svc
    weight: 100
  port:
    targetPort: 8080
  tls:
    termination: edge
    insecureEdgeTerminationPolicy: Redirect
```

### Admin Route

```yaml
apiVersion: route.openshift.io/v1
kind: Route
metadata:
  name: admin
  namespace: your-namespace
  labels:
    app: admin
spec:
  host: app.example.com
  path: /admin/remote
  to:
    kind: Service
    name: admin-svc
    weight: 100
  port:
    targetPort: 8080
  tls:
    termination: edge
    insecureEdgeTerminationPolicy: Redirect
```

When you add a new remote (e.g. `surveys`): Route path `/surveys/remote`, Service name `surveys-svc` — everything else identical.

---

## How these fit into Helm

Each app's Helm chart has a `route.yaml` template. The template is **identical for all apps** and uses a conditional for the path:

```yaml
{{- if .Values.route.path }}
path: {{ .Values.route.path }}
{{- end }}
```

Only `values.yaml` differs:

```yaml
# projects/meetings/helm/values.yaml
appName:     meetings
contextRoot: meetings/remote
route:
  host: app.example.com
  path: /meetings/remote
  tls:
    termination: edge
```

Harness runs `helm upgrade --install` on each deploy. Routes are applied automatically.

---

## How Tomcat paths align with Route paths

When you `COPY dist/meetings/ /usr/local/tomcat/webapps/meetings/remote/` in the Dockerfile:
- Tomcat creates a context at `/meetings/remote`
- `remoteEntry.json` is served at pod path `/meetings/remote/remoteEntry.json`

HAProxy sends `/meetings/remote` requests to the meetings pod, and Tomcat serves from the right context. The path is preserved end-to-end.

```
Browser: GET app.example.com/meetings/remote/remoteEntry.json
  → HAProxy: path matches /meetings/remote → meetings pod
  → Tomcat: context /meetings/remote → webapps/meetings/remote/
  → File: webapps/meetings/remote/remoteEntry.json ✓
```

For the host-app, Tomcat context is `ROOT` (`webapps/ROOT/`), path `/`.

---

## Applying Routes manually (without Helm)

```bash
oc login https://your-cluster-api:6443
oc project your-namespace
oc apply -f openshift-route-meetings.yaml
oc get routes
oc describe route meetings
```

---

## Verifying Routes work

```bash
# 1. Services present?
oc get services
# Should show: host-app-svc, meetings-svc, reporting-svc, admin-svc

# 2. Routes registered?
oc get routes
# NAME       HOST/PORT          PATH               SERVICES        PORT
# host-app   app.example.com                       host-app-svc    8080
# meetings   app.example.com    /meetings/remote   meetings-svc    8080

# 3. Reach host-app?
curl -L https://app.example.com/
# Should return host-app index.html

# 4. Reach a remote's remoteEntry?
curl https://app.example.com/meetings/remote/remoteEntry.json
# Should return JSON (the import map)

# 5. In browser DevTools → Network: filter by 'remoteEntry'
#    Should see successful GET /meetings/remote/remoteEntry.json
```

---

## Troubleshooting

**404 on remoteEntry.json:**
- Is the pod running? `oc get pods`
- Is the Tomcat context path correct? Check Dockerfile `COPY` destination and `CONTEXT_ROOT` build arg.
- Is the Route path correct? `oc describe route meetings` → check `Path:` field.

**Shell loads but remotes don't:**
```bash
cat /usr/local/tomcat/webapps/ROOT/federation.manifest.json
# Should show: "meetings": "/meetings/remote/remoteEntry.json"
# If it shows localhost URLs: the local dev manifest was deployed.
# Check that Tekton ng-build uses --configuration=production.
```

**Requests to /meetings/123 return wrong thing:**
```bash
oc describe route host-app
# The "Path:" line should be empty (no path = catch-all)

oc exec -it <host-app-pod-name> -- cat /usr/local/tomcat/webapps/ROOT/WEB-INF/web.xml
# Should show the 404 → /index.html SPA fallback error-page block
```

---

## Summary table

| Request | Matched Route | Handled by | Why |
|---|---|---|---|
| `app.example.com/` | host-app (no path) | host-app pod | catch-all |
| `app.example.com/meetings/123` | host-app (no path) | host-app pod | `/meetings/remote` doesn't match `/meetings/1` |
| `app.example.com/meetings/remote/remoteEntry.json` | meetings (/meetings/remote) | meetings pod | longer path wins |
| `app.example.com/meetings/remote/main.abc.js` | meetings (/meetings/remote) | meetings pod | longer path wins |
| Any unknown path | host-app (no path) | host-app pod | catch-all → Angular 404 page |
