# Security & Privacy Shield

Denvora Groundwork is designed with a **zero-trust, zero-execution** security boundary so end users and developers never suffer secret leaks, malicious package execution, or directory traversal attacks.

---

## 1. Zero Code Execution (Malware / Virus Prevention)
- Groundwork **never** runs `npm install`, `npm ci`, lifecycle scripts (`preinstall` / `postinstall`), `eval()`, or dynamic `import()` / `require()` on third-party packages.
- All symbol inspection is pure **static AST parsing** of `.d.ts` declaration files via the TypeScript Compiler API (`ts.createProgram`).

## 2. Tarball Sandbox Hardening (`src/verify/tarball.ts`)
- **Integrity Verification:** Verifies `sha512` / `sha384` / `sha256` / `sha1` SRI or hex `sha1` checksums using `crypto.timingSafeEqual`, failing closed on unrecognized non-empty hash formats before unpacking.
- **Zip-Slip & Traversal Guards:** Rejects null bytes, backslashes (`\`), Windows drive prefixes (`C:`), `..` segments, absolute paths, and entries escaping the isolated temp sandbox.
- **Strict Entry Allowlist:** Drops symlinks, hardlinks, FIFOs, device nodes, and all executable code (`.js`, `.mjs`, `.cjs`, `.sh`, `.bat`, `.ps1`, `.exe`, `.wasm`, `.node`). Only `package.json` and `*.d.{ts,mts,cts}` files are extracted.
- **Resource & Bomb Caps:** Maximum 15 MB compressed download (enforced on stream even without `Content-Length`), 50 MB extracted size, 500 declaration files, 3 MB per declaration file, and automatic `cleanup()` in `finally` blocks (including `@types/*` fallbacks).

## 3. Secret & Privacy Shield (`src/core/limits.ts` & `src/core/sanitize.ts`)
- **Strict File Blacklist:** Immediately rejects queries or paths referencing `.env`, `.env.*`, `.envrc`, `credentials.*`, `client_secrets*.json`, `service-account*.json`, `secrets.*`, `token.json`, `auth.json`, `.npmrc`, `.yarnrc`, `.git-credentials`, `.netrc`, `.htpasswd`, `.pgpass`, `.my.cnf`, `kubeconfig`, `id_*`, `*.pem`, `*.key`, `*.keystore`, `*.jks`, `*.pfx`, `*.p12`, or directories `.ssh`, `.aws`, `.gnupg`, `.kube`, `.docker`.
- **Credential Auto-Redaction (`[REDACTED_SECRET]`):** Strips OpenAI/Stripe/Anthropic `sk-`/`pk-` keys, GitHub PATs (`ghp_`, `github_pat_`), AWS keys (`AKIA...`), Google/Gemini keys (`AIza...`), npm tokens (`npm_...`), Slack tokens (`xox...`), JWTs, Bearer/Basic headers, URI database passwords (`postgres://user:pass@`), and private key blocks.
- **OS Path & Prompt-Injection Sanitization:** Masks local user home directories (`redactLocalPaths`), strips JSDoc comments from signatures, and strips null bytes, zero-width spaces, and Unicode directional-override (bidi) characters.

## 4. Network & Symlink Containment (`src/core/http.ts`, `verify_installed`, `verify_project`)
- **Host Allowlist:** Outbound requests are strictly limited to `https://registry.npmjs.org` and `https://api.osv.dev` (HTTPS only, standard port, no embedded URL credentials, max 3 allowlisted redirects canceling previous redirect bodies, 8-second timeouts across streaming reads).
- **Local Symlink Escape Guard:** Reads in `verify_installed` and `verify_project` resolve canonical paths (`fs.realpathSync`) before parsing JSON/declarations and enforce `isPathWithinRoot()` to block prefix bypasses and symlinks escaping `projectRoot`.
