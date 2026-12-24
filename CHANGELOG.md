# Changelog

All notable changes to **Denvora Groundwork MCP** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.2.3] - 2026-12-24

### Security & Dependencies
- Merged Dependabot updates: `tar` `8.1.6` → `8.1.9` (#9) and `@types/node` `26.6.11` → `26.6.12` (#10).
- Ran `npm audit fix` to patch transitive `hono` advisory (`GHSA-fchq-xxfc-3c5m`), restoring `npm audit` to **0 vulnerabilities**.

### Documentation & Wiki
- Updated `README.md` (EN/ID) and `wiki/Getting-Started.md` to accurately document **GitHub Packages** (`@ardenpratamamaskuri404/denvora-groundwork`) and local clone setup (noting `npmjs.org` is planned for `v1.0.0`).
- Updated `README.md`, `wiki/Home.md`, `wiki/Tools-Reference.md`, `wiki/Architecture-and-SDD.md`, `wiki/Security-and-Privacy-Shield.md`, `wiki/Maintenance-and-Release.md`, `wiki/Roadmap.md`, and `SECURITY.md` with `McpServer.registerTool()` / `ToolAnnotations` details, Glama tool-definition rating (`A`), automated GitHub Packages workflow, and hardened tarball/HTTP/symlink guarantees.
- Updated `src/server.ts`, `src/core/http.ts` (`User-Agent`), and `scratch/test_mcp_client.mjs` to `0.2.3`.

---

## [0.2.2] - 2026-12-24

### Fixed & Improved
- **Documentation & Version Alignment:** Synchronized all version references across `README.md`, `wiki/`, `src/server.ts`, and `src/core/http.ts` (`User-Agent`) to `0.2.2`.
- **Full 12-Tool Contract Parity:** Updated internal `docs/TOOLS.md` and public `wiki/` references to consistently cover `groundwork_status`, `verify_project`, `plan_mode`, and all current parameter enums.

---

## [0.2.1] - 2026-12-09

### Improved
- **TDQS Tool Metadata & Disambiguation (`src/server.ts`):** Migrated all 12 tools from deprecated `server.tool()` to `server.registerTool()` with explicit `title`, MCP `ToolAnnotations` (`readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true`, accurate `openWorldHint`), clearer when-to-use / when-not-to-use disambiguation, behavioral transparency, and parameter constraints/examples (especially `plan_mode` and `verify_*` tools).

---

## [0.2.0] - 2026-12-05

### Added
- **New Tool `verify_project`:** Read-only batch audit of local `package.json` dependencies checking node_modules presence, typosquat alerts, and optional batch OSV CVE queries (`api.osv.dev/v1/querybatch`).
- **New Tool `plan_mode`:** Deterministic Mode Router (`advisor`, `brainstorm`, `plan`, `workflow`, `build`, `debug`, `review`) synchronized with [`denvora-ai-skills`](https://github.com/ardenpratamamaskuri404/denvora-ai-skills), including Decision Card blueprints, tool orchestration order, Secret Shield guardrails, and offline fallbacks.
- **Complete 9-Document SDD Knowledge Pack:** `plan_template` now supports all 9 templates (`brief`, `prd`, `workflow`, `tasks`, `decisions`, `architecture`, `test-plan`, `launch-checklist`, `brainstorm-canvas`) in English and Indonesian (`lite` and `full`).
- **GitHub Wiki & Maintenance Suite:** Added bilingual Wiki pages under `wiki/`, CI workflow (`.github/workflows/ci.yml`), Dependabot configuration, and issue/PR templates.

### Security & Hardening
- **Expanded Secret & Privacy Shield:** Added `.envrc`, `.htpasswd`, `.pgpass`, `.my.cnf`, `kubeconfig`, `secrets.*`, `token.json`, `auth.json`, `.kube`, and `.docker` to blacklisted patterns (`src/core/limits.ts`).
- **Expanded Credential Redaction:** Now redacts URI passwords (`://user:pass@`), JWT tokens, Google/Gemini API keys (`AIza...`), npm tokens (`npm_...`), Slack tokens (`xox...`), and OS user home paths (`redactLocalPaths`).
- **Tarball & Declaration Path Hardening:** Added strict entry-type allowlisting (`File`/`Directory` only), backslash/drive-letter blocking, sandbox containment checks, streaming response byte caps (`readBodyBufferWithLimit`), redirect depth limit (`MAX_REDIRECTS = 3`), and `@types/*` declaration cleanup.
- **Local Symlink Escape Prevention:** `verify_installed` and `verify_project` now validate canonical `realpathSync` containment within `projectRoot` and prevent directory-prefix bypasses.

### Fixed
- Fixed `verify_symbol` ignoring `subpath` parameter (`importPath` vs `subpath` mismatch) and fixed temp leak when falling back to `@types/*`.
- Fixed `suggest_symbol` discarding real AST `kind` and `signature` metadata.
- Fixed `verify_installed` missing `declaredRange`, `lockfileVersion`, and local `@types/*` fallback.
- Fixed `scan_vulnerabilities` requiring `version` instead of defaulting to `latest`.
- Fixed `typosquat.ts` resolving `data/popular-packages.json` relative to `cwd` instead of package root (`import.meta.url`), and included `data/` in published package `files`.
- Removed stale references to excluded `docs/` files across `CONTRIBUTING.md`, source headers, and tool evidence refs.

---

## [0.1.0] - 2026-11-14

### Added
- Initial public release of Denvora Groundwork MCP over stdio (`groundwork/1`).
- 10 initial tools: `groundwork_status`, `verify_package`, `verify_symbol`, `suggest_symbol`, `scan_vulnerabilities`, `verify_installed`, `plan_brainstorm`, `plan_template`, `plan_check`, `plan_next_slice`.
- Bilingual (EN/ID) README, MIT License, `SECURITY.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`.
