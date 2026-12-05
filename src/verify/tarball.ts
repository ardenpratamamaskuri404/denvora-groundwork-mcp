/**
 * Tarball extraction sandbox and integrity verification.
 * Enforces zero-execution static analysis, zip-slip guards, and checksum verification.
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import * as tar from 'tar';
import { safeFetch, readBodyBufferWithLimit } from '../core/http.js';
import { LIMITS, isBlacklistedSecretFile } from '../core/limits.js';

export class TarballSecurityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TarballSecurityError';
  }
}

export interface ExtractedPackage {
  packageDir: string;
  entryDeclarationFile: string | null;
  cleanup: () => void;
}

function safeDigestEqual(expected: string, actual: string): boolean {
  const a = Buffer.from(expected, 'utf-8');
  const b = Buffer.from(actual, 'utf-8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Verifies SRI integrity string (sha512/sha384/sha256/sha1) or hex sha1 shasum against a Buffer.
 * Fails closed on any unrecognized non-empty integrity string.
 */
export function verifyIntegrity(buffer: Buffer, integrityOrShasum?: string): boolean {
  if (!integrityOrShasum || !integrityOrShasum.trim()) return true; // Only allow fallback when registry omits hash
  const trimmed = integrityOrShasum.trim();

  const sriMatch = trimmed.match(/^(sha512|sha384|sha256|sha1)-(.+)$/);
  if (sriMatch) {
    const [, alg, expected] = sriMatch;
    const actual = crypto.createHash(alg!).update(buffer).digest('base64');
    return safeDigestEqual(expected!, actual);
  }

  // Hex sha1 (shasum)
  if (/^[a-f0-9]{40}$/i.test(trimmed)) {
    const actual = crypto.createHash('sha1').update(buffer).digest('hex');
    return safeDigestEqual(trimmed.toLowerCase(), actual.toLowerCase());
  }

  return false;
}

/**
 * Downloads and safely extracts a package tarball into an isolated temporary directory.
 * Only extracts package.json and TypeScript declaration files (*.d.ts, *.d.mts, *.d.cts).
 */
export async function downloadAndExtractTarball(
  tarballUrl: string,
  integrity?: string
): Promise<ExtractedPackage> {
  const response = await safeFetch(tarballUrl, {
    maxBytes: LIMITS.MAX_COMPRESSED_TARBALL_BYTES,
  });

  if (!response.ok) {
    throw new Error(`Failed to download tarball: HTTP ${response.status}`);
  }

  const buffer = await readBodyBufferWithLimit(response, LIMITS.MAX_COMPRESSED_TARBALL_BYTES);

  // Check integrity
  if (integrity && !verifyIntegrity(buffer, integrity)) {
    throw new TarballSecurityError('Tarball integrity verification failed (checksum mismatch).');
  }

  // Create isolated temp directory with unpredictable suffix
  const nonce = crypto.randomBytes(8).toString('hex');
  const tempDir = path.join(os.tmpdir(), `denvora-tarball-${Date.now()}-${nonce}`);
  fs.mkdirSync(tempDir, { recursive: true, mode: 0o700 });
  const resolvedTempDir = path.resolve(tempDir);

  let fileCount = 0;
  let totalExtractedBytes = 0;

  const tarballPath = path.join(tempDir, 'package.tgz');
  fs.writeFileSync(tarballPath, buffer, { mode: 0o600 });

  try {
    await tar.extract({
      file: tarballPath,
      cwd: tempDir,
      strict: true,
      preservePaths: false,
      filter: (filePath, entry) => {
        const normalized = filePath.replace(/\\/g, '/');

        // 1. Prevent null-byte injection, backslashes, drive prefixes, path traversal, or absolute paths
        if (
          filePath.includes('\0') ||
          filePath.includes('\\') ||
          /^[a-zA-Z]:/.test(normalized) ||
          normalized.split('/').includes('..') ||
          path.posix.isAbsolute(normalized) ||
          path.isAbsolute(filePath)
        ) {
          throw new TarballSecurityError(`Path traversal attempt detected in tarball: ${filePath}`);
        }

        const resolvedTarget = path.resolve(resolvedTempDir, normalized);
        if (
          resolvedTarget !== resolvedTempDir &&
          !resolvedTarget.startsWith(resolvedTempDir + path.sep)
        ) {
          throw new TarballSecurityError(`Tarball entry escapes extraction sandbox: ${filePath}`);
        }

        // 2. Reject symlinks, hardlinks, FIFOs, and special device entries
        const entryType = 'type' in entry ? String(entry.type) : 'File';
        if (entryType !== 'File' && entryType !== 'Directory') {
          return false;
        }

        if (entryType === 'Directory') {
          return !isBlacklistedSecretFile(normalized);
        }

        // 3. Reject any blacklisted secret files bundled by mistake
        if (isBlacklistedSecretFile(normalized)) {
          return false;
        }

        // 4. Strict allowlist: ONLY exact package.json or TypeScript declaration files
        const base = path.posix.basename(normalized).toLowerCase();
        const isPkgJson = base === 'package.json';
        const isDts =
          base.endsWith('.d.ts') ||
          base.endsWith('.d.mts') ||
          base.endsWith('.d.cts');

        if (!isPkgJson && !isDts) {
          return false;
        }

        fileCount++;
        if (fileCount > LIMITS.MAX_DECLARATION_FILES) {
          throw new TarballSecurityError(
            `Tarball contains too many declaration files (limit: ${LIMITS.MAX_DECLARATION_FILES}).`
          );
        }

        const fileSize = entry.size || 0;
        if (isDts && fileSize > LIMITS.MAX_SINGLE_DECLARATION_BYTES) {
          throw new TarballSecurityError(
            `Single declaration file ${filePath} (${fileSize} bytes) exceeds limit (${LIMITS.MAX_SINGLE_DECLARATION_BYTES} bytes).`
          );
        }

        totalExtractedBytes += fileSize;
        if (totalExtractedBytes > LIMITS.MAX_EXTRACTED_BYTES) {
          throw new TarballSecurityError(
            `Total extracted size exceeds limit (${LIMITS.MAX_EXTRACTED_BYTES} bytes).`
          );
        }

        return true;
      },
    });
  } catch (err) {
    try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch {}
    throw err;
  } finally {
    try { fs.unlinkSync(tarballPath); } catch {}
  }

  // npm tarballs conventionally extract into a top-level "package/" folder
  const standardPackageDir = path.join(tempDir, 'package');
  const packageDir = fs.existsSync(standardPackageDir) ? standardPackageDir : tempDir;

  return {
    packageDir,
    entryDeclarationFile: null,
    cleanup: () => {
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
      } catch {}
    },
  };
}
