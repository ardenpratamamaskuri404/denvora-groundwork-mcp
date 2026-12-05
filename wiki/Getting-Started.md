# Getting Started

Denvora Groundwork runs locally over `stdio` JSON-RPC 2.0 using Node.js (`>= 22.0.0`). It requires **zero API keys** and makes **zero external LLM calls**.

---

## Choose Your Installation Plan

### Plan A — Global / Instant (Recommended)

Once published to npm, any MCP client can invoke Groundwork directly via `npx`:

```json
{
  "mcpServers": {
    "denvora-groundwork": {
      "command": "npx",
      "args": ["-y", "denvora-groundwork"]
    }
  }
}
```

Or run directly from GitHub without waiting for npm cache propagation:

```json
{
  "mcpServers": {
    "denvora-groundwork": {
      "command": "npx",
      "args": ["-y", "github:ardenpratamamaskuri404/denvora-groundwork-mcp"]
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
- **Claude Code CLI:** `claude mcp add denvora-groundwork -- npx -y denvora-groundwork`
- **Cursor:** Settings → Features → MCP → Add New MCP Server (`command`: `npx -y denvora-groundwork`)
- **Kiro IDE:** `.kiro/settings/mcp.json`

---

## Smoke Check After Setup

Ask your AI assistant:

> *"Check Denvora Groundwork MCP status with `groundwork_status`."*

Expected response: `schema: "groundwork/1"`, `version: "0.2.0"`, `verdict: "verified"`, `toolCount: 12`, and `secretShield: "active"`.
