# Roadmap

**Strategy:** Deliver rock-solid, zero-hallucination npm/TypeScript verification and Spec-Driven Development collaboration with `denvora-ai-skills`, backed by strong security boundaries and measurable benchmarks before v1.0.0.

---

## Completed Milestones

### v0.1.0 — Core Foundation & Initial Public Release
- [x] Strict TypeScript MCP server (`groundwork/1` contract over stdio)
- [x] Core security layer: Host allowlist, Secret Blacklist, Redaction, Atomic Disk Cache
- [x] Verify Module Phase 1–3 (`verify_package`, `verify_symbol`, `suggest_symbol`, `scan_vulnerabilities`, `verify_installed`)
- [x] Plan Module (`plan_brainstorm`, `plan_template`, `plan_check`, `plan_next_slice`)
- [x] Open-source governance (`LICENSE`, `SECURITY.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`)

### v0.2.3 — Dependency Patch, Zero-Vulnerability Lockfile & Full Docs/Wiki Refresh
- [x] Merge Dependabot updates (`tar` `8.1.9`, `@types/node` `26.6.12`) and patch `hono` via `npm audit fix` (`0 vulnerabilities`)
- [x] Update `README.md`, `SECURITY.md`, and all `wiki/` pages with accurate GitHub Packages (`@ardenpratamamaskuri404/denvora-groundwork`) install instructions, `ToolAnnotations` metadata, Glama `A` badge note, and hardened sandbox documentation

### v0.2.2 — Documentation Audit & Release Alignment
- [x] Synchronize `README.md`, `wiki/`, `docs/TOOLS.md`, and HTTP `User-Agent` to `v0.2.2`
- [x] Document all 12 `groundwork/1` tools (`groundwork_status`, `verify_project`, `plan_mode`, and updated parameter enums) consistently across docs

### v0.2.1 — TDQS Tool Definition & Metadata Polish
- [x] Migrate all 12 tools to `McpServer.registerTool()` with `title` and MCP `ToolAnnotations` (`readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`)
- [x] Improve TDQS disambiguation, behavioral transparency, and parameter semantics across all tools (especially `plan_mode` and `verify_*`)

### v0.2.0 — Feature Expansion, Security Hardening & Skill Alignment
- [x] Expand `plan_template` pack to all 9 SDD documents (`brief`, `prd`, `workflow`, `tasks`, `decisions`, `architecture`, `test-plan`, `launch-checklist`, `brainstorm-canvas`) in `en` + `id`
- [x] Add `verify_project` tool for read-only batch dependency & OSV vulnerability auditing
- [x] Add `plan_mode` tool (`denvora-ai-skills` Mode Router & Decision Card scaffolding)
- [x] Fix `verify_symbol` subpath parameter forwarding + `@types/*` cleanup + relative evidence refs
- [x] Fix `suggest_symbol` AST metadata (`kind` + `signature`) & `scan_vulnerabilities` optional `latest` resolution
- [x] Harden symlink containment (`realpathSync`), streaming byte limits, URI/JWT/API-key redaction, and package-relative typosquat data resolution
- [x] Add GitHub Wiki (`wiki/`), `CHANGELOG.md`, Dependabot, and cross-OS GitHub Actions CI

---

## Next Up

### v0.9.0 — Benchmark & Beta Readiness
- [ ] Build 50–100 case hallucination benchmark dataset (with typed controls & real version breakages)
- [ ] Run paired with/without Groundwork comparison (`denvora-ai-skills` alone vs `denvora-ai-skills` + Groundwork)
- [ ] Automated CI template-parity sync check between `src/plan/pack.ts` and `denvora-ai-skills`
- [ ] Cross-client verification matrix across Antigravity, Claude Desktop, Claude Code, Cursor, and Kiro

### v1.0.0 — General Availability
- [ ] Publish stable `1.0.0` to npm with provenance
- [ ] Verify MCP registry & Glama listings with published benchmark numbers

### v2.0 (Exploratory / Parked)
- [ ] Additional ecosystems (Python / PyPI, Go, Rust)
- [ ] Private npm registry read-only support for teams
- [ ] Argument-shape & overload signature checks
- [ ] Specialized domain plan packs (Mobile, Data/ML, E-Commerce)
