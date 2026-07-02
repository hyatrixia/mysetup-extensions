# Prompt: bootstrap the monorepo

Read agent/agent-instructions.md, then follow agent/skills/setup-workspace.md end to end.

Inputs:
- org: <org>
- host_name: shell
- remotes: <remote-1>, <remote-2>
- registry: <registry-url or TODO>
- route domain: <apps.cluster.domain or TODO>
- DEV namespace: <namespace or TODO>
- Jira: <JIRA-ID>

Stop at every phase checkpoint and show me the diff before continuing. Use templates/ verbatim — do not write Dockerfiles, helm templates, or federation configs from memory.
