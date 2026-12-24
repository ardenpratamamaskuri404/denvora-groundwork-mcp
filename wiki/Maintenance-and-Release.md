# Maintenance & Release Guide

This guide covers ongoing repository hygiene, security checks, and publishing new releases cleanly.

---

## Pre-Release Verification Checklist

Run these commands from the repository root (`c:\laragon\www\denvora-mcp` / cloned repo):

```bash
# 1. Clean & install exact dependencies
npm ci

# 2. Typecheck & compile strict TypeScript into dist/
npm run clean && npm run build

# 3. Run full unit & security test suite
npm test

# 4. Run live end-to-end stdio JSON-RPC client & safety audit
npm run test:e2e
npm run audit:safety

# 5. Audit dependencies for known high/critical vulnerabilities
npm audit --audit-level=high

# 6. Inspect exact npm tarball contents (verify no .env, docs/, or local paths)
npm pack --dry-run
```

---

## Publishing a Release

1. Update version in `package.json` and `src/server.ts`, plus entries in `CHANGELOG.md` and `wiki/Roadmap.md`.
2. Merge release branch into `main` via Pull Request after GitHub Actions CI passes on both `ubuntu-latest` and `windows-latest`.
3. Create & push an annotated git tag:
   ```bash
   git tag -a v0.2.3 -m "Release v0.2.3"
   git push origin v0.2.3
   ```
4. Create a GitHub Release from the tag (`gh release create v0.2.3 --verify-tag --latest`). This automatically triggers `.github/workflows/publish-github-package.yml` to publish `@ardenpratamamaskuri404/denvora-groundwork` to **GitHub Packages**.
5. Publish to public `npmjs.org` (planned for `v1.0.0`):
   ```bash
   npm publish --access public
   ```

---

## Syncing the Wiki to GitHub Wiki

GitHub Wiki pages can be maintained under `wiki/` in this repo and synced to GitHub's `.wiki.git` remote:

```bash
git clone https://github.com/ardenpratamamaskuri404/denvora-groundwork-mcp.wiki.git ../denvora-wiki
cp wiki/*.md ../denvora-wiki/
cd ../denvora-wiki && git add . && git commit -m "docs(wiki): sync wiki v0.2.3" && git push
```
