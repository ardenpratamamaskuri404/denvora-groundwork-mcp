# Contributing to Denvora Groundwork MCP

Thank you for your interest in contributing to **Denvora Groundwork**! Groundwork is a deterministic verification and planning MCP server for AI coding assistants designed to collaborate natively with [`denvora-ai-skills`](https://github.com/ardenpratamamaskuri404/denvora-ai-skills).

## Philosophy

1. **Honesty over coverage:** Never guess. Return `unverifiable` with an explicit reason code when data cannot be proven.
2. **Never execute untrusted package code:** No `npm install`, no `require()`, no post-install hooks. AST and static declaration analysis only.
3. **Secret & Privacy Shield:** Never inspect, leak, or log `.env` files, credentials, or local machine paths. Auto-redact secrets as `[REDACTED_SECRET]`.
4. **Stable public contract:** Tool names, inputs, and `groundwork/1` envelopes documented in [`wiki/Tools-Reference.md`](wiki/Tools-Reference.md) must remain backward-compatible within v1.x.

## Development Setup

```bash
# Clone the repository
git clone https://github.com/ardenpratamamaskuri404/denvora-groundwork-mcp.git
cd denvora-groundwork-mcp

# Install dependencies
npm install

# Compile strict TypeScript & verify types
npm run typecheck
npm run build

# Run unit & security tests
npm test

# Run live stdio MCP client & adversarial safety checks
npm run test:e2e
npm run audit:safety
```

## Making Changes

1. Fork or branch from `main`.
2. Keep slices atomic: implement one fix, feature, or rule at a time with unit and adversarial tests.
3. Ensure strict TypeScript compilation (`npm run build`), full test suite (`npm test`), and `npm audit --audit-level=high` pass cleanly.
4. Update [`CHANGELOG.md`](CHANGELOG.md) and [`wiki/`](wiki/Home.md) when adding tools or changing documented behavior.
5. Submit a Pull Request using `.github/PULL_REQUEST_TEMPLATE.md`.

## Questions & Feedback

Open an issue at [https://github.com/ardenpratamamaskuri404/denvora-groundwork-mcp/issues](https://github.com/ardenpratamamaskuri404/denvora-groundwork-mcp/issues).
