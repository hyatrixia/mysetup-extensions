# Prompt: create or audit a release branch

Read agent/agent-instructions.md, then follow agent/skills/setup-release-branch.md.

Mode: <create | audit>
Inputs:
- app_name: <name>
- Jira: <JIRA-ID>
- DEV values (create mode): image repo <...>, route host <...>, apiBaseUrl <...>, federationManifest (shell only) <...>

Create mode: prepare the branch locally and show me the diff — do not push until I confirm. Audit mode: report every file differing from main and classify it against the allowed diff set.
