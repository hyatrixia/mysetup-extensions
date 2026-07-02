{{/* Shared helpers — identical across every app chart. Do not edit per app. */}}
{{- define "mfe.name" -}}{{ .Values.app.name }}{{- end -}}
{{- define "mfe.labels" -}}
app.kubernetes.io/name: {{ include "mfe.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end -}}
{{- define "mfe.selectorLabels" -}}
app.kubernetes.io/name: {{ include "mfe.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end -}}
