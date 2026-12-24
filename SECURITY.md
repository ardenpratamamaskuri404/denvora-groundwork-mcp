# Security Policy — Denvora Groundwork MCP

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 0.2.x   | :white_check_mark: |
| 0.1.x   | :white_check_mark: |

## Privacy & Security Guarantees

Denvora Groundwork is built with a zero-trust, deterministic, zero-execution security architecture:

1. **Zero External LLM Calls & Zero API Keys:** The server runs completely locally over `stdio`, making zero calls to external LLM providers.
2. **Secret & Privacy Shield:**
   - **Absolute File & Directory Blacklist:** Groundwork strictly rejects queries or paths referencing `.env`, `.env.*`, `.envrc`, `credentials.*`, `client_secrets*.json`, `service-account*.json`, `secrets.*`, `token.json`, `auth.json`, `.npmrc`, `.yarnrc`, `.git-credentials`, `.netrc`, `.htpasswd`, `.pgpass`, `.my.cnf`, `kubeconfig`, `id_*`, `*.pem`, `*.key`, `*.keystore`, `*.jks`, `*.pfx`, `*.p12`, or sensitive directories (`.ssh`, `.aws`, `.gnupg`, `.kube`, `.docker`).
   - **Expanded Auto-Redaction:** Credentials and tokens (OpenAI/Anthropic/Stripe `sk-`/`pk-`, GitHub `ghp_`/`github_pat_`, AWS `AKIA...`, Google/Gemini `AIza...`, npm `npm_...`, Slack `xox...`, JWTs, Bearer/Basic headers, URI database passwords `postgres://user:pass@`, and private key blocks) are automatically masked as `[REDACTED_SECRET]`. Local home paths are masked via `redactLocalPaths`.
   - **No Environment Dumps:** The server never exports or dumps `process.env`.
3. **Zero Code Execution (Malware Prevention):** Static analysis only via the TypeScript Compiler API. Groundwork never executes `npm install`, lifecycle scripts (`preinstall`/`postinstall`), `eval()`, or dynamic `import()`/`require()` of downloaded code.
4. **Hardened Network Allowlist:** Outbound HTTPS requests are restricted strictly to `registry.npmjs.org` and `api.osv.dev` on standard ports with no embedded URL credentials, at most 3 allowlisted redirects (canceling previous redirect response bodies), 8-second timeouts covering both headers and streaming reads, and streaming byte caps (`readBodyBufferWithLimit`).
5. **Hardened Tarball & Symlink Sandboxes:**
   - Tarballs are checksum-verified (`sha512`/`sha384`/`sha256`/`sha1` SRI or hex `sha1`) using `crypto.timingSafeEqual`, failing closed on any unrecognized non-empty hash format before unpacking.
   - Zip-slip paths (null bytes, backslashes, drive prefixes, `..`, escapes) and non-File/Directory tar entries (symlinks, hardlinks, FIFOs, devices) are blocked; only `package.json` and `*.d.{ts,mts,cts}` files are extracted, with guaranteed cleanup in `finally` blocks (including `@types/*` fallbacks).
   - Local reads in `verify_installed` and `verify_project` resolve canonical paths (`fs.realpathSync`) before reading JSON/declarations and enforce `isPathWithinRoot()` to prevent prefix bypasses and symlinks escaping `projectRoot`.

## Reporting a Vulnerability

If you discover a security issue or vulnerability in Denvora Groundwork, please do not open a public issue.

Please report vulnerabilities privately to the maintainer:
- **Maintainer:** Arden Pratama Maskuri
- **Email:** [ardenpratamam2008@gmail.com](mailto:ardenpratamam2008@gmail.com)
- **GitHub:** [@ardenpratamamaskuri404](https://github.com/ardenpratamamaskuri404)

We will respond promptly and coordinate a security patch.
