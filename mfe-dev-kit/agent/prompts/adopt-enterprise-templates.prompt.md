# Prompt: adopt our enterprise pipeline/helm templates

Read agent/agent-instructions.md, then follow agent/skills/adopt-enterprise-templates.md.

Inputs:
- Enterprise helm template: <attached / pasted / path>
- Enterprise pipeline template: <attached / pasted / path>
- Mandatory vs customizable: <what I know, or "unknown - list your assumptions per item for me to confirm">
- Jira: <JIRA-ID>

Enterprise structure wins; our values contract (app.name/role, image.*, route.*, envConfig, federationManifest) and the single context=<app_name> pipeline parameter must survive. Produce the reconciliation table and key-mapping table BEFORE writing any files, and wait for my confirmation. Do not push to release branches.
