# Prompt: normalize a legacy helm chart

Read agent/agent-instructions.md, then follow agent/skills/normalize-helm.md.

Inputs:
- app_name: <name>, role: <host|remote>
- Jira: <JIRA-ID>
- Legacy chart: <attached / pasted below / path>

Produce the full mapping table (M/D/E/S/U for every knob), the normalized Chart.yaml + values.yaml, and the rendered-diff proof. Never edit helm/templates/ for this app — anything that doesn't fit values.yaml goes in the Unmapped Report with a proposal.
