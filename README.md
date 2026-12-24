<div align="center">

<p align="center">
  <img src="assets/denvora-logo-mcp.png" alt="Denvora Groundwork MCP" width="640" />
</p>

**Ground your AI before it builds.**  
*100% local (`stdio`) deterministic verification and spec-driven planning MCP server for AI coding assistants.*

[![Version](https://img.shields.io/badge/version-0.2.3-blue.svg)](https://github.com/ardenpratamamaskuri404/denvora-groundwork-mcp/releases/tag/v0.2.3)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![MCP Protocol](https://img.shields.io/badge/MCP-stdio%20(JSON--RPC%202.0)-purple.svg)](https://modelcontextprotocol.io/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3%20(Strict)-3178C6.svg)](tsconfig.json)
[![Security Shield](https://img.shields.io/badge/Secret%20Shield-Active-success.svg)](SECURITY.md)
[![Glama MCP Server](https://glama.ai/mcp/servers/ardenpratamamaskuri404/denvora-groundwork-mcp/badges/score.svg)](https://glama.ai/mcp/servers/ardenpratamamaskuri404/denvora-groundwork-mcp)

**[Releases](https://github.com/ardenpratamamaskuri404/denvora-groundwork-mcp/releases)** · **[Packages](https://github.com/ardenpratamamaskuri404/denvora-groundwork-mcp/packages)** · **[Wiki](wiki/Home.md)** · **[Tools Reference](wiki/Tools-Reference.md)** · **[Skill Integration](wiki/Skill-Integration-Guide.md)** · **[Security Model](SECURITY.md)** · **[Changelog](CHANGELOG.md)**

</div>

---

## 💡 Why Groundwork?

AI coding assistants sound convincing even when they are guessing. They hallucinate nonexistent npm methods, use deprecated parameters, skip planning constraints, and risk exposing sensitive credentials.

**Denvora Groundwork** is an open-source [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) server built to eliminate hallucinations and guide **Spec-Driven Development (SDD)** alongside [`denvora-ai-skills`](https://github.com/ardenpratamamaskuri404/denvora-ai-skills):

1. **Verify (Facts over Hallucinations):** True static AST analysis on `.d.ts` declaration files, live npm registry metadata, typosquatting alarms, project dependency audits, and OSV CVE scanning. Verdicts are strictly three-state: `verified`, `not_found`, or `unverifiable` — **never a guess**.
2. **Plan & Skill Alignment (Spec-Driven Development):** Bilingual (Indonesian & English) brainstorming frameworks, all **9 SDD Blueprint templates**, deterministic mode routing (`plan_mode`), plan completeness gates, and atomic slice task scheduling.
3. **Secret & Privacy Shield:** Zero-execution sandbox for user privacy. Rejects queries or symlinks targeting `.env`, credentials, SSH/AWS/Kube keys, and automatically redacts API keys, JWTs, and DB credentials into `[REDACTED_SECRET]`.
4. **100% Local `stdio` Server (Zero API Keys & Zero LLM Calls):** Runs directly on your own machine as a local child process spawned by your IDE/AI client over `stdio` JSON-RPC 2.0 — **no hosted cloud server, no remote MCP URL, no login, and no external LLM calls**.

---

## 🏛️ System Architecture

<p align="center">
  <img src="assets/denvora-groundwork-architecture.png" alt="Denvora Groundwork MCP Architecture: AI Assistant Clients, Local Stdio Protocol, Dual-Engine Core, and Evidence-Backed Verdicts" width="100%">
</p>

---

## 🛠️ The 12 Public Tools

All 12 tools are registered via `McpServer.registerTool()` with explicit `title`, MCP `ToolAnnotations` (`readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true`, accurate `openWorldHint`), and the stable public schema `groundwork/1` (rated **A** for tool definitions on Glama). See the complete reference in the **[Tools Wiki](wiki/Tools-Reference.md)**.

### 🔍 Verify Module (npm / TypeScript AST & Project Audit Engine)

| Tool | What It Does | Verdicts / Evidence |
|---|---|---|
| `verify_package` | Checks if an npm package exists, detects typosquat lookalike names, verifies version publication, and inspects TypeScript declaration types (`bundled`, `definitelytyped`, `none`). | `verified`, `not_found`, `unverifiable` |
| `verify_symbol` | Downloads package tarball into an isolated sandbox (with `@types/*` fallback), extracts `.d.ts` declarations safely, and runs TypeScript compiler AST analysis (`ts.createProgram`) across root or `subpath` exports and optional `kind` filters. | `verified`, `not_found`, `unverifiable` |
| `suggest_symbol` | Uses Levenshtein + substring ranking to recommend the closest real exported symbol names along with their AST `kind` and `signature`. | Ranked symbol exports + signatures |
| `scan_vulnerabilities` | Queries `api.osv.dev` for CVEs, GHSA advisories, severity ratings, and `fixedIn` versions (supports exact versions or auto-resolves `latest`). | Advisory list & CVE IDs |
| `verify_installed` | Inspects local `node_modules` without internet access (with `declaredRange`, `lockfileVersion`, local `@types/*` fallback, and symlink escape containment). | Local package version, lock state & AST |
| `verify_project` | Read-only batch audit across local `package.json` dependencies: flags missing installs, typosquats, and optional batch OSV vulnerability alerts. | Dependency matrix & batch CVEs |

### 📋 Plan & Skill Collaboration Module (Spec-Driven Development Engine)

| Tool | What It Does | Outputs |
|---|---|---|
| `plan_mode` | Synchronized [`denvora-ai-skills`](https://github.com/ardenpratamamaskuri404/denvora-ai-skills) Mode Router (`advisor`, `brainstorm`, `plan`, `workflow`, `build`, `debug`, `review`) returning ordered Groundwork tool calls, Decision Card scaffolding, and offline fallbacks. | Mode, tool pipeline & guardrails |
| `plan_brainstorm` | Generates at most 3 focused clarifying questions (skipping already-`known` facts) and scope reduction frameworks (`MoSCoW`, `Smallest Lovable v1`). Bilingual (EN/ID). | `blockingQuestions`, `frameworks`, `nextStep` |
| `plan_template` | Generates structured SDD skeletons for **9 document types** (`brief`, `prd`, `workflow`, `tasks`, `decisions`, `architecture`, `test-plan`, `launch-checklist`, `brainstorm-canvas`) in `lite` or `full` (`en` / `id`). | Bilingual sections & markdown skeleton |
| `plan_check` | Quality gate for plans & context: checks missing sections, ambiguous terms (*"fast"*, *"easy"*, *"bagus"*) lacking numbers, non-goals, checkboxes, and leaked credentials. | `ready` vs `needs-work` with blocker list |
| `plan_next_slice` | Parses markdown task lists with checkboxes (`- [ ]`), dependencies (`[after: T1]`), focus tags, and verification steps (`[verify: npm test]`), detecting deadlocks and returning the next unblocked slice. | Next task, blocked tasks, deadlock detection |

### ⚡ Core Status Tool

- `groundwork_status`: Reports runtime invariants, tool inventory (`12`), active Secret Shield boundaries, and transport health over stdio.

---

## 🛡️ Secret & Privacy Shield

User security and confidentiality are non-negotiable. Denvora Groundwork enforces hard technical boundaries:

- **Strict File Blacklist:** Rejects queries or paths targeting sensitive files and directories:
  - `.env`, `.env.*`, `.envrc`
  - `credentials.*`, `client_secrets*.json`, `service-account*.json`, `secrets.*`, `token.json`, `auth.json`
  - `.npmrc`, `.yarnrc`, `.git-credentials`, `.netrc`, `.htpasswd`, `.pgpass`, `.my.cnf`, `kubeconfig`
  - `id_*`, `*.pem`, `*.key`, `*.keystore`, `*.jks`, `*.pfx`, `*.p12`
  - Sensitive directories: `~/.ssh`, `~/.aws`, `~/.gnupg`, `~/.kube`, `~/.docker`
- **Symlink & Path Traversal Protection:** Rejects invalid package identifiers, zip-slip tarballs (backslashes, drive prefixes, `..`), and symlinks resolving outside `projectRoot`.
- **Credential Auto-Redaction:** Automatically masks API keys (`sk-...`, `ghp_...`, `github_pat_...`, `AKIA...`, `AIza...`, `npm_...`, `xox...`), JWTs, Bearer/Basic headers, URI database passwords (`postgres://user:pass@`), and private key blocks into `[REDACTED_SECRET]`, plus local user home paths via `redactLocalPaths`.
- **Zero Code Execution:** Never runs `npm install`, lifecycle scripts, or `require()` on third-party packages; extracts only `package.json` and `.d.{ts,mts,cts}` files inside a checksum-verified sandbox.
- **Strict Host Allowlist:** HTTPS requests are restricted strictly to `registry.npmjs.org` and `api.osv.dev` (standard port, no embedded URL credentials, max 3 allowlisted redirects, streaming byte limits).

See [`SECURITY.md`](SECURITY.md) and the **[Security Wiki](wiki/Security-and-Privacy-Shield.md)** for full details.

---

## 🚀 Quickstart & Installation (Local `stdio` MCP)

Denvora Groundwork is a **local MCP server** — it runs directly on your computer via standard `stdio` transport (Node.js `>= 22.0.0`), spawned by your AI client. There is **no hosted remote URL** and **no API key**.

- **100% Offline-Capable Tools:** `groundwork_status`, `verify_installed`, `verify_project` (with `checkVulnerabilities: false`), and all `plan_*` tools work completely offline with zero network requests.
- **Read-Only Registry/CVE Tools:** `verify_package`, `verify_symbol`, `suggest_symbol`, `scan_vulnerabilities`, and optional `verify_project` CVE scans send read-only HTTPS queries strictly to `registry.npmjs.org` and `api.osv.dev`.
- **Local Cache:** Registry metadata is cached locally at `~/.denvora/groundwork-cache` (configurable via `CACHE_DIR`; delete this folder anytime to clear cache).

Choose **Plan A (GitHub Packages)** or **Plan B (Local Git Clone & Build)**:

### 📦 Choose Your Installation Plan

| Method | Best For | Prerequisites | Command |
|---|---|---|---|
| **Plan A: GitHub Packages** | Quickest published install (`@ardenpratamamaskuri404/denvora-groundwork`) | Node.js (>= 22) + GitHub Packages auth (`.npmrc`) | `npx -y @ardenpratamamaskuri404/denvora-groundwork` |
| **Plan B: Local Clone & Build** | Offline use, no registry token, source inspection | Git + Node.js (>= 22) | `node /path/to/denvora-groundwork-mcp/dist/index.js` |

> **Registry note:** Releases are currently published to **[GitHub Packages](https://github.com/ardenpratamamaskuri404/denvora-groundwork-mcp/packages)** as `@ardenpratamamaskuri404/denvora-groundwork` (public `npmjs.org` release is planned for `v1.0.0`). To use Plan A, add `@ardenpratamamaskuri404:registry=https://npm.pkg.github.com` and a GitHub token with `read:packages` in your `~/.npmrc`.

If using **Plan B** (recommended for zero-auth local usage), clone and compile `dist/index.js` first:

```bash
git clone https://github.com/ardenpratamamaskuri404/denvora-groundwork-mcp.git
cd denvora-groundwork-mcp
npm install
npm run build
```

> **Windows path tip:** In JSON configs below, use forward slashes (`C:/path/to/denvora-groundwork-mcp/dist/index.js`) or escaped backslashes (`C:\\path\\to\\denvora-groundwork-mcp\\dist\\index.js`).

---

### Configuration by Client

#### 1. Antigravity IDE & CLI

Open **MCP Servers** in Antigravity → **Manage MCP Servers** → **View raw config** (`mcp_config.json`):

**Plan A (GitHub Packages via NPX):**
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

**Plan B (Local Clone):**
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

#### 2. Claude Desktop & Claude Code

Edit `%APPDATA%\Claude\claude_desktop_config.json` (Windows) or `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS):

**Plan A (GitHub Packages via NPX):**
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

**Plan B (Local Clone):**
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

#### 3. Cursor & VS Code

In Cursor Settings → **Features** → **MCP** → **Add New MCP Server**:
- **Name:** `denvora-groundwork`
- **Type:** `command`
- **Plan A Command:** `npx -y @ardenpratamamaskuri404/denvora-groundwork`
- **Plan B Command:** `node /absolute/path/to/denvora-groundwork-mcp/dist/index.js`

#### 4. Kiro IDE

Add to `.kiro/settings/mcp.json`:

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

### ✅ Verify Connection & How It Flows in Practice

1. Restart or reload MCP servers in your IDE/client, then ask your AI: *"Check `groundwork_status`"* — it should report `version: "0.2.3"`, `toolCount: 12`, and `secretShield: "active"`.
2. **Typical workflow:** `plan_mode` (route intent) → `plan_brainstorm` / `plan_template` (shape SDD spec) → `plan_check` (validate quality & zero secret leaks) → `verify_package` / `verify_symbol` / `verify_installed` (prove APIs before coding) → `plan_next_slice` (execute one verified task at a time) → `verify_project` (pre-release dependency & CVE check).

---

## 🤝 Synergy with `denvora-ai-skills`

Denvora Groundwork is built as the deterministic fact-checking & planning companion for [`denvora-ai-skills`](https://github.com/ardenpratamamaskuri404/denvora-ai-skills):

- **`denvora-ai-skills` (Behavior & Safeguards):** Read Before Write, Scoped Edits Only, Dependency Discipline, Decision Cards, Mode Routing, and Honest Reporting.
- **`denvora-groundwork-mcp` (Sensors & Evidence):** Static `.d.ts` AST verification, batch project dependency & CVE audits, 9-document SDD blueprints, quality gate checks, and `plan_mode` orchestration.

Both work together cleanly or independently (with graceful offline fallback). See the **[Skill Integration Wiki](wiki/Skill-Integration-Guide.md)**.

---

## 📚 Wiki & Documentation

Explore our documentation pages in [`wiki/`](wiki/Home.md):
- [Wiki Home](wiki/Home.md)
- [Getting Started](wiki/Getting-Started.md)
- [Tools Reference (12 Tools)](wiki/Tools-Reference.md)
- [Skill Integration Guide](wiki/Skill-Integration-Guide.md)
- [Security & Privacy Shield](wiki/Security-and-Privacy-Shield.md)
- [Architecture & SDD](wiki/Architecture-and-SDD.md)
- [Maintenance & Release Guide](wiki/Maintenance-and-Release.md)
- [Roadmap](wiki/Roadmap.md)

---

## 🧪 Development & Maintenance

```bash
# Clone the repository
git clone https://github.com/ardenpratamamaskuri404/denvora-groundwork-mcp.git
cd denvora-groundwork-mcp

# Install dependencies
npm install

# Compile strict TypeScript
npm run build

# Run unit & security test suites
npm test

# Run end-to-end stdio JSON-RPC & safety audits
npm run test:e2e
npm run audit:safety

# Audit dependencies & inspect npm package tarball
npm audit --audit-level=high
npm pack --dry-run
```

---

## Panduan Penggunaan & Instalasi (Bahasa Indonesia)

Selamat datang di **Denvora Groundwork MCP (`v0.2.3`)**! Server MCP ini dibuat khusus untuk memverifikasi kebenaran package dan kode secara deterministik serta menyusun rencana spesifikasi teknis (**Spec-Driven Development**) sebelum AI mulai menulis kode.

### ❓ Mengapa AI Coding Membutuhkan Denvora Groundwork?

Saat ngoding dibantu AI Assistant (seperti Antigravity, Claude, Cursor, atau Kiro), sering kali AI:
- **Halusinasi Nama Fungsi/API:** Menyebutkan method yang tidak pernah ada di library npm.
- **Mengabaikan Versi:** Memakai sintaks lama yang sudah di-*deprecate* atau tidak ada di versi terpasang.
- **Risiko Typosquatting & CVE:** Memasang package tiruan berbahaya atau dependency yang punya celah keamanan.
- **Langsung Ngoding Tanpa Rencana:** Kode melebar ke mana-mana tanpa batasan Non-Goals dan tanpa tes jelas.
- **Risiko Kebocoran Data:** Tidak sengaja membaca `.env`, token, atau kunci privat.

**Denvora Groundwork MCP** adalah **MCP server berbentuk lokal** (`stdio`) yang berjalan langsung di komputer Anda sebagai sub-proses milik IDE/AI client — **bukan server cloud/SaaS remote**, tidak butuh akun, **tanpa API key**, dan **tanpa panggilan LLM eksternal**.

- **Alat 100% Offline:** `groundwork_status`, `verify_installed`, `verify_project` (saat `checkVulnerabilities: false`), serta seluruh tool `plan_*` bekerja penuh tanpa koneksi internet.
- **Alat Cek Online Read-Only:** `verify_package`, `verify_symbol`, `suggest_symbol`, `scan_vulnerabilities`, dan opsi scan CVE di `verify_project` hanya menghubungi `registry.npmjs.org` dan `api.osv.dev` secara read-only lewat HTTPS.
- **Cache Lokal:** Metadata npm disimpan secara lokal di `~/.denvora/groundwork-cache` (bisa diubah via `CACHE_DIR`, aman dihapus kapan saja untuk membersihkan cache).

---

### 🌟 Fitur Utama Denvora Groundwork (`v0.2.3`)

1. **Modul Verifikasi (6 Tools):**
   - **AST Declaration Analysis (`verify_symbol`):** Mengekstrak file `.d.ts` (termasuk `subpath` & fallback `@types/*`) dan memverifikasi export secara statis lewat TypeScript Compiler API (`verified`, `not_found`, atau `unverifiable`).
   - **Saran Symbol Akurat (`suggest_symbol`):** Memberi rekomendasi nama export terdekat lengkap dengan tipe (`kind`) dan signature aslinya.
   - **Audit Proyek & Kerentanan (`verify_project`, `scan_vulnerabilities`):** Mengecek seluruh dependency `package.json` secara batch terhadap typosquatting dan database OSV CVE (`api.osv.dev`).
   - **Inspeksi Lokal Tanpa Internet (`verify_installed`):** Mengecek `node_modules` lokal, rentang versi `package.json`, `package-lock.json`, serta perlindungan symlink containment.

2. **Modul Rencana & Kolaborasi Skill (5 Tools):**
   - **Mode Router (`plan_mode`):** Selaras langsung dengan [`denvora-ai-skills`](https://github.com/ardenpratamamaskuri404/denvora-ai-skills) untuk memilih mode kerja (`Advisor`, `Brainstorm`, `Plan`, `Workflow`, `Build`, `Debug`, `Review`), urutan tool Groundwork, dan format Decision Card.
   - **Brainstorming Terarah (`plan_brainstorm`):** Maksimal 3 pertanyaan penjelas + kerangka prioritas (`MoSCoW` / `Smallest Lovable v1`).
   - **9 Template SDD Lengkap (`plan_template`):** Mendukung `brief`, `prd`, `workflow`, `tasks`, `decisions`, `architecture`, `test-plan`, `launch-checklist`, dan `brainstorm-canvas` dalam Bahasa Indonesia dan Inggris (`lite` / `full`).
   - **Gerbang Kualitas (`plan_check`) & Pelacak Tugas (`plan_next_slice`):** Mendeteksi kata ambigu tanpa angka, bagian wajib yang hilang, deadlock dependensi tugas, serta kebocoran secret.

3. **Perisai Privasi & Anti-Virus / Zero Execution (Secret & Privacy Shield):**
   - **Dilarang Eksekusi Kode Paket Luar:** Tidak pernah menjalankan `npm install`, `postinstall`, atau `require()` terhadap package pihak ketiga.
   - **Blacklist File Rahasia & Symlink Guard:** Menolak akses ke `.env*`, `credentials.*`, `token.json`, `id_rsa`, `.pem`, `.key`, `.ssh`, `.aws`, `.kube`, `.docker`, dan menolak symlink yang keluar dari folder proyek.
   - **Sensor Otomatis (`[REDACTED_SECRET]`):** Menyensor API key (`sk-...`, `AIza...`, `ghp_...`, `npm_...`), JWT, Bearer token, password di URL database (`postgres://user:pass@`), dan path home OS pengguna.

---

### 💻 Cara Pemasangan & Konfigurasi Lokal (Pilih Plan A atau Plan B)

| Metode | Cocok Untuk | Syarat | Cara Pakai |
|---|---|---|---|
| **Plan A: GitHub Packages** | Instalasi langsung paket rilis (`@ardenpratamamaskuri404/denvora-groundwork`) | Node.js (>= 22) + token `read:packages` di `.npmrc` | `npx -y @ardenpratamamaskuri404/denvora-groundwork` |
| **Plan B: Klon Lokal & Build** | Penggunaan offline tanpa token registry, inspeksi source | Git + Node.js (>= 22) | `node /path/to/denvora-groundwork-mcp/dist/index.js` |

> **Catatan registry:** Saat ini rilis dipublikasikan di **[GitHub Packages](https://github.com/ardenpratamamaskuri404/denvora-groundwork-mcp/packages)** sebagai `@ardenpratamamaskuri404/denvora-groundwork` (publikasi ke `npmjs.org` direncanakan pada `v1.0.0`). Untuk Plan A, tambahkan `@ardenpratamamaskuri404:registry=https://npm.pkg.github.com` dan token `read:packages` pada `~/.npmrc`.

Jika memilih **Plan B (Klon Lokal — direkomendasikan tanpa auth)**, clone repositori dan jalankan build terlebih dahulu agar berkas `dist/index.js` tersedia:

```bash
git clone https://github.com/ardenpratamamaskuri404/denvora-groundwork-mcp.git
cd denvora-groundwork-mcp
npm install
npm run build
```

> **Catatan path Windows:** Pada konfigurasi JSON di bawah, gunakan garis miring maju (`C:/path/to/denvora-groundwork-mcp/dist/index.js`) atau backslash ganda (`C:\\path\\to\\denvora-groundwork-mcp\\dist\\index.js`).

#### 1. Antigravity IDE & CLI

Buka konfigurasi MCP (`mcp_config.json`) di Antigravity:

**Plan A (GitHub Packages via NPX):**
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

**Plan B (Klon Lokal):**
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

#### 2. Claude Desktop & Claude Code

Edit `%APPDATA%\Claude\claude_desktop_config.json` (Windows) atau `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS):

**Plan A (GitHub Packages via NPX):**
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

**Plan B (Klon Lokal):**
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

#### 3. Cursor & VS Code

Masuk ke **Cursor Settings** → **Features** → **MCP** → **Add New MCP Server**:
- **Name:** `denvora-groundwork`
- **Type:** `command`
- **Perintah Plan A:** `npx -y @ardenpratamamaskuri404/denvora-groundwork`
- **Perintah Plan B:** `node /absolute/path/to/denvora-groundwork-mcp/dist/index.js`

#### 4. Kiro IDE

Tambahkan ke berkas `.kiro/settings/mcp.json`:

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

#### ✅ Cara Cek Koneksi & Alur Kerja Sehari-hari

1. Setelah menyimpan konfigurasi di atas dan me-reload MCP di IDE, uji dengan meminta AI: *"Cek status koneksi Denvora Groundwork MCP (`groundwork_status`)."* Jika aktif, server akan menjawab `version: "0.2.3"`, `toolCount: 12`, dan `secretShield: "active"`.
2. **Alur penggunaan praktis:**
   - **Tentukan mode:** `plan_mode` mengarahkan AI ke mode yang tepat (`advisor`, `brainstorm`, `plan`, `workflow`, `build`, `debug`, `review`).
   - **Rapikan rencana:** `plan_brainstorm` + `plan_template` menyusun spesifikasi SDD, lalu `plan_check` memastikan rencana bebas kata ambigu dan bebas kebocoran secret.
   - **Verifikasi sebelum koding:** `verify_package`, `verify_symbol`, `suggest_symbol`, dan `verify_installed` memastikan package serta simbol API benar-benar ada.
   - **Eksekusi & audit rilis:** `plan_next_slice` mengambil 1 task yang siap dikerjakan, dan `verify_project` / `scan_vulnerabilities` memeriksa kesehatan dependency sebelum rilis.

---

### 📋 Daftar 12 Alat Groundwork & Contoh Perintah

| Nama Alat | Fungsi Singkat | Contoh Instruksi ke AI |
|---|---|---|
| `groundwork_status` | Memeriksa status kesehatan server (`v0.2.3`) dan perisai privasi. | *"Cek status koneksi Denvora Groundwork MCP."* |
| `verify_package` | Memeriksa eksistensi package npm, deprecation, lookalike, dan tipe TS. | *"Periksa apakah package `lucide-react` aman dan punya tipe bawaan."* |
| `verify_symbol` | Memverifikasi method/class/type di `.d.ts` (mendukung `subpath` & `@types/*`). | *"Verifikasi apakah `zod` meng-export `z` sebelum dipakai."* |
| `suggest_symbol` | Memberikan saran export terdekat lengkap dengan `kind` dan signature-nya. | *"Carikan nama fungsi format tanggal yang benar di `date-fns`."* |
| `scan_vulnerabilities` | Memeriksa laporan CVE keamanan di OSV (otomatis `latest` jika versi kosong). | *"Cek apakah `express` versi `4.17.1` punya kerentanan di OSV."* |
| `verify_installed` | Mengecek package lokal di `node_modules`, `package.json`, dan lockfile. | *"Periksa versi `typescript` yang terpasang di proyek lokal ini."* |
| `verify_project` | Audit massal `package.json`: dependency hilang, typosquat, & batch CVE OSV. | *"Audit seluruh dependency proyek ini dan cek CVE-nya lewat `verify_project`."* |
| `plan_mode` | Router mode kolaborasi `denvora-ai-skills` + urutan alat yang harus dijalankan. | *"Saya mau bikin fitur baru, tentukan mode kerja dan langkah alatnya."* |
| `plan_brainstorm` | Mengajukan maks 3 pertanyaan penjelas & kerangka prioritas fitur. | *"Ajukan pertanyaan klarifikasi sebelum kita merancang modul ekspor PDF."* |
| `plan_template` | Menyediakan 9 cetak biru dokumen SDD (`prd`, `workflow`, `architecture`, dll). | *"Buatkan template PRD Blueprint dan Workflow untuk proyek kasir."* |
| `plan_check` | Memvalidasi rencana, mendeteksi kata ambigu, non-goals, dan kebocoran key. | *"Audit file `PRD.md`, pastikan statusnya ready sebelum koding."* |
| `plan_next_slice` | Menentukan task berikutnya yang tidak terblokir dependensi beserta tesnya. | *"Baca `TASKS.md` dan ambil 1 task berikutnya yang siap dikerjakan."* |

---

### 🤝 Sinergi dengan `denvora-ai-skills`

Denvora Groundwork bekerja selaras dengan repositori [`denvora-ai-skills`](https://github.com/ardenpratamamaskuri404/denvora-ai-skills):
- **`denvora-ai-skills`:** Mengatur disiplin kerja AI (Read Before Write, Scoped Edits, komunikasi empatik bilingual, Decision Cards, dan laporan jujur).
- **`denvora-groundwork-mcp`:** Menyediakan bukti teknis deterministik (analisis AST TypeScript nyata, audit CVE proyek, 9 template SDD, `plan_mode` router, dan pelacakan task atomik).

---

## 📚 Core Principles

- **Deterministic Facts:** Static AST declaration analysis without guessing or hallucinating APIs.
- **Spec-Driven Planning:** Structured bilingual (ID / EN) templates across 9 SDD document types.
- **Strict Privacy & Security Shield:** Zero third-party code execution, tarball/symlink sandboxing, and automatic secret redaction.
- **Zero API Keys & Zero External LLM Calls:** 100% local, lightweight, and deterministic execution.

---

## 🤝 Contributing & Community

Contributions are welcome! Please read [`CONTRIBUTING.md`](CONTRIBUTING.md), [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md), and the [`wiki/`](wiki/Home.md) before opening a pull request or submitting issues.

---

## 📄 License

This project is open-source under the [MIT License](LICENSE).  
Copyright (c) 2026 Arden Pratama Maskuri.
