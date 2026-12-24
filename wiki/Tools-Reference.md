# Tools Reference (`groundwork/1`)

All **12 tools** are registered via `McpServer.registerTool()` with explicit `title`, MCP `ToolAnnotations` (`readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true`, accurate `openWorldHint`), and conform to the `groundwork/1` result envelope with three strict verdicts:
- `verified` — confirmed with concrete evidence (`evidence[]`).
- `not_found` — exhaustive check proved the package/symbol does not exist.
- `unverifiable` — cannot be proven deterministically (always includes a `reason` code).

---

## 1. Status Tool

### `groundwork_status`
Reports server version (`0.2.3`), tool count (`12`), transport health, and active Secret Shield invariants (`openWorldHint: false`).

---

## 2. Verify Module (6 Tools)

| Tool | Parameters | Purpose |
|---|---|---|
| `verify_package` | `name`, `version?`, `ecosystem?` | Checks npm registry existence, deprecation notices, repository URL, TypeScript types (`bundled` / `definitelytyped` / `none`), and typosquat lookalike warnings. |
| `verify_symbol` | `package`, `symbol`, `version?`, `importPath?` / `subpath?`, `kind?` | Downloads tarball into an isolated sandbox, extracts `.d.ts` files safely, falls back to `@types/*` if needed, and runs TypeScript AST analysis (`ts.createProgram`). |
| `suggest_symbol` | `package`, `symbol` (or `query`), `version?`, `importPath?` / `subpath?`, `limit?` | Uses Levenshtein + substring matching to suggest closest real exports **preserving real `kind` and `signature`**. |
| `scan_vulnerabilities` | `package`, `version?` (defaults to `latest`), `ecosystem?` | Queries `https://api.osv.dev/v1/query` for CVEs, GHSA IDs, severity scores, and `fixedIn` versions. |
| `verify_installed` | `projectRoot?`, `package`, `symbol?`, `importPath?` / `subpath?` | Zero-network inspection of `node_modules`, reading `declaredRange` (`package.json`), `lockfileVersion` (`package-lock.json`), local `@types/*`, and enforcing symlink containment. |
| `verify_project` | `projectRoot?`, `includeDev?`, `checkVulnerabilities?`, `maxPackages?` | Batch-audits local `package.json` dependencies (missing installs, typosquats, optional batch OSV CVE check via `/v1/querybatch`). |

---

## 3. Plan & Skill Collaboration Module (5 Tools)

| Tool | Parameters | Purpose |
|---|---|---|
| `plan_mode` | `request`, `hasProject?`, `language?` (`en` / `id`) | Synchronized `denvora-ai-skills` Mode Router (`advisor`, `brainstorm`, `plan`, `workflow`, `build`, `debug`, `review`) returning ordered Groundwork tool calls and Decision Card format. |
| `plan_brainstorm` | `idea?`, `context?`, `stage?`, `known?`, `language?` | Returns at most 3 targeted blocking questions (skipping already-`known` topics) and scope-reduction frameworks (`MoSCoW`, `Smallest Lovable v1`). |
| `plan_template` | `doc?` / `type?`, `level?` (`lite` / `full`), `language?`, `projectName?` | Generates structured markdown skeletons & plain-language hints for all 9 SDD docs: `brief`, `prd`, `workflow`, `tasks`, `decisions`, `architecture`, `test-plan`, `launch-checklist`, `brainstorm-canvas`. |
| `plan_check` | `doc?` / `type?`, `text?` / `content?`, `context?`, `language?` | Quality gate: blocks leaked secrets, missing required sections, missing checkboxes (`- [ ]`), missing Non-Goals, and flags ambiguous wording lacking measurable thresholds. |
| `plan_next_slice` | `tasksText`, `focus?` | Parses markdown checklist tasks (`[after: T1]`, `[verify: ...]`, `[focus: ...]`), detects cycles/deadlocks, and selects the next unblocked task. |
