# Architecture & Spec-Driven Development (SDD)

## System Layout

```text
denvora-groundwork-mcp/
├── src/
│   ├── index.ts                  # Stdio MCP CLI entrypoint (#!/usr/bin/env node)
│   ├── server.ts                 # McpServer.registerTool() registry (12 tools, title, ToolAnnotations, Zod)
│   ├── core/
│   │   ├── limits.ts             # Allowlists, size caps, Secret Blacklist, pkg name validation
│   │   ├── sanitize.ts           # Secret redaction, bidi/zero-width strip, signature cleanup
│   │   ├── http.ts               # Allowlisted HTTPS fetch + streaming byte guard
│   │   ├── cache.ts              # Atomic SHA-256 disk cache (~/.denvora/groundwork-cache)
│   │   └── result.ts             # groundwork/1 envelope & verdict constructors
│   ├── verify/
│   │   ├── registry.ts           # npm registry client with TTL & stale fallback
│   │   ├── typosquat.ts          # Levenshtein & lookalike checks vs popular packages
│   │   ├── tarball.ts            # Hardened tar extraction sandbox
│   │   └── symbols.ts            # Entry resolver (exports/types/@types) & TS Compiler AST analyzer
│   ├── plan/
│   │   └── pack.ts               # Bilingual SDD template pack (9 templates) & vague-term list
│   └── tools/                    # One standalone handler module per MCP tool
├── data/
│   └── popular-packages.json     # Curated package list bundled with npm package
├── test/                         # Vitest unit, security & tool tests
├── wiki/                         # GitHub Wiki documentation pages
└── .github/                      # CI (Ubuntu + Windows), Dependabot, GitHub Packages publish workflow, templates
```

## Design Invariants

1. **Deterministic Three-State Model:** `verified`, `not_found`, or `unverifiable` (never guessed).
2. **Evidence-Backed Responses:** Every verified/not-found check includes exact `evidence[]` entries without leaking local temp paths or OS usernames.
3. **Graceful Offline Degradation:** When network calls fail or return 5xx, `registry.ts` falls back to stale cache safely or reports `unverifiable` (`reason: "network"`).
