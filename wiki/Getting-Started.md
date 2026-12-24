# Getting Started

Denvora Groundwork runs locally over `stdio` JSON-RPC 2.0 using Node.js (`>= 22.0.0`). It requires **zero API keys** and makes **zero external LLM calls**.

---

## Choose Your Installation Plan

### Plan A — GitHub Packages (`@ardenpratamamaskuri404/denvora-groundwork`)

Published automatically on every GitHub Release via `.github/workflows/publish-github-package.yml` (`npmjs.org` release is targeted for `v1.0.0`). Configure your `~/.npmrc` with `@ardenpratamamaskuri404:registry=https://npm.pkg.github.com` and a GitHub token with `read:packages`, then run:

```json
{
  "mcpServers": {
    "denvora-groundwork": {
      "command": "npx",
      "args": ["-y", "@ardenpratamamaskuri404/denvora-groundwork"]
    }
  }
}
```

### Plan B — Local Clone (Offline / Auditing / Local MCP Development)

```bash
git clone https://github.com/ardenpratamamaskuri404/denvora-groundwork-mcp.git
cd denvora-groundwork-mcp
npm install
npm run build
npm test
```

Point your MCP client directly to `dist/index.js`:

```json
{
  "mcpServers": {
    "denvora-groundwork": {
      "command": "node",
      "args": ["/absolute/path/to/denvora-groundwork-mcp/dist/index.js"]
    }
  }
}
```

---

## Client Configuration Locations

- **Antigravity IDE:** MCP Servers → Manage MCP Servers → View raw config (`mcp_config.json`). Set `"disabled": false`.
- **Claude Desktop:**
  - Windows: `%APPDATA%\Claude\claude_desktop_config.json`
  - macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Claude Code CLI:** `claude mcp add denvora-groundwork -- node /absolute/path/to/denvora-groundwork-mcp/dist/index.js`
- **Cursor:** Settings → Features → MCP → Add New MCP Server (`command`: `node /absolute/path/to/denvora-groundwork-mcp/dist/index.js` or `npx -y @ardenpratamamaskuri404/denvora-groundwork`)
- **Kiro IDE:** `.kiro/settings/mcp.json`

---

## Smoke Check After Setup

Ask your AI assistant:

> *"Check Denvora Groundwork MCP status with `groundwork_status`."*

Expected response: `schema: "groundwork/1"`, `version: "0.2.3"`, `verdict: "verified"`, `toolCount: 12`, and `secretShield: "active"`.
