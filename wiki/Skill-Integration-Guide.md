# Skill Integration Guide (`denvora-ai-skills` + `denvora-groundwork`)

**Denvora Groundwork MCP** is engineered to pair natively with [`denvora-ai-skills`](https://github.com/ardenpratamamaskuri404/denvora-ai-skills).

---

## Role Separation

| Layer | Repository | Responsibility |
|---|---|---|
| **Behavior & Safeguards** | `denvora-ai-skills` | *How* the AI interacts: Read-Before-Write, Scoped Edits Only, Dependency Discipline, Decision Cards, Mode Routing, and Honest Reporting. |
| **Evidence & Tooling** | `denvora-groundwork-mcp` | *Facts & Checks*: Static `.d.ts` AST verification, typosquat detection, OSV CVE audits, PRD quality gate scoring, and atomic slice scheduling. |

Each component works independently:
- If Groundwork MCP is offline, `denvora-ai-skills` falls back honestly to built-in Markdown references.
- Without the skill installed, any MCP client (Antigravity, Claude, Cursor, Kiro) still benefits from `plan_mode` and Groundwork's structured `groundwork/1` tool contracts.

---

## End-to-End Collaborative Workflow

```text
1. User Request
   └─ plan_mode(request, hasProject, language)
      Routes cleanly to: advisor | brainstorm | plan | workflow | build | debug | review

2. Advisor / Brainstorm (when exploring ideas)
   ├─ plan_brainstorm -> <=3 blocking questions + MoSCoW / Smallest Lovable v1
   └─ verify_package  -> prove every library in Decision Card options actually exists

3. Plan (Spec-Driven Development)
   ├─ plan_template(doc: "prd" | "architecture" | "test-plan") -> SDD Blueprint
   └─ plan_check -> gate until status === "ready" (zero vague terms, zero secret leaks)

4. Workflow & Build (One Verified Slice at a Time)
   ├─ plan_template(doc: "workflow" | "tasks")
   ├─ plan_next_slice -> pick next unblocked task with [verify: ...] step
   ├─ verify_installed / verify_symbol -> verify exports before writing import lines
   └─ Edit scoped files -> run local verify command -> check off slice

5. Debug & Pre-Release Review
   ├─ suggest_symbol -> fix misremembered export names with AST signatures
   ├─ verify_project(checkVulnerabilities: true) -> audit all project deps & OSV CVEs
   └─ plan_check(doc: "launch-checklist") -> verify readiness before tag/release
```

---

## Enabling Local Collaboration in Antigravity IDE

Ensure your local build (`dist/index.js`) is compiled and enabled in your `mcp_config.json`:

```json
{
  "mcpServers": {
    "denvora-groundwork": {
      "command": "node",
      "args": ["/path/to/denvora-groundwork-mcp/dist/index.js"],
      "disabled": false
    }
  }
}
```
