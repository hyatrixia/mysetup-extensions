# Prompt: add a shared lib

Read agent/agent-instructions.md, then follow agent/skills/add-shared-lib.md.

Inputs:
- scope: <shared | domain>
- type: <ui | util | data-access | feature>
- name: <name>
- Jira: <JIRA-ID>
- Code to extract (if any): <paths>

Check for an existing lib that already covers this BEFORE generating anything; if one exists, propose extending it and stop.
