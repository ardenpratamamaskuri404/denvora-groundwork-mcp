import crypto from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { verifyIntegrity } from '../../../src/verify/tarball.js';

describe('Tarball Integrity Verification (src/verify/tarball.ts)', () => {
  const payload = Buffer.from('denvora-groundwork-tarball-payload', 'utf-8');

  it('accepts matching sha512 SRI, sha256 SRI, and hex sha1 shasum', () => {
    const sha512 = 'sha512-' + crypto.createHash('sha512').update(payload).digest('base64');
    const sha256 = 'sha256-' + crypto.createHash('sha256').update(payload).digest('base64');
    const hexSha1 = crypto.createHash('sha1').update(payload).digest('hex');

    expect(verifyIntegrity(payload, sha512)).toBe(true);
    expect(verifyIntegrity(payload, sha256)).toBe(true);
    expect(verifyIntegrity(payload, hexSha1)).toBe(true);
  });

  it('rejects tampered payloads and unrecognized non-empty integrity formats', () => {
    const validSha512 = 'sha512-' + crypto.createHash('sha512').update(payload).digest('base64');
    const tampered = Buffer.from('tampered-payload', 'utf-8');

    expect(verifyIntegrity(tampered, validSha512)).toBe(false);
    expect(verifyIntegrity(payload, 'unknown-alg-12345')).toBe(false);
    expect(verifyIntegrity(payload, 'not-a-valid-hash')).toBe(false);
  });
});
