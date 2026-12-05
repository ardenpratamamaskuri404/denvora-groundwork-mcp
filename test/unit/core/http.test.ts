import { describe, it, expect } from 'vitest';
import {
  validateUrl,
  readBodyBufferWithLimit,
  SecurityError,
  TimeoutError,
} from '../../../src/core/http.js';

describe('Safe HTTP Client (src/core/http.ts)', () => {
  it('allows registry.npmjs.org and api.osv.dev over HTTPS', () => {
    const url1 = validateUrl('https://registry.npmjs.org/express');
    expect(url1.hostname).toBe('registry.npmjs.org');

    const url2 = validateUrl('https://api.osv.dev/v1/query');
    expect(url2.hostname).toBe('api.osv.dev');
  });

  it('rejects non-HTTPS URLs', () => {
    expect(() => validateUrl('http://registry.npmjs.org/express')).toThrow(SecurityError);
    expect(() => validateUrl('http://registry.npmjs.org/express')).toThrow(/requires HTTPS/);
  });

  it('rejects non-allowlisted hosts immediately', () => {
    expect(() => validateUrl('https://evil.attacker.com/malicious')).toThrow(SecurityError);
    expect(() => validateUrl('https://evil.attacker.com/malicious')).toThrow(/not in the allowlist/);
  });

  it('rejects local/loopback endpoints and embedded credentials or custom ports to prevent SSRF', () => {
    expect(() => validateUrl('https://localhost:8080/admin')).toThrow(SecurityError);
    expect(() => validateUrl('https://127.0.0.1/secrets')).toThrow(SecurityError);
    expect(() => validateUrl('https://169.254.169.254/latest/meta-data/')).toThrow(SecurityError);
    expect(() => validateUrl('https://user:pass@registry.npmjs.org/express')).toThrow(SecurityError);
    expect(() => validateUrl('https://registry.npmjs.org:8443/express')).toThrow(SecurityError);
  });

  it('enforces streaming byte limit when Content-Length is absent', async () => {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(64));
        controller.enqueue(new Uint8Array(64));
        controller.close();
      },
    });
    const res = new Response(stream);
    await expect(readBodyBufferWithLimit(res, 100, 1000)).rejects.toThrow(SecurityError);
  });

  it('aborts stalled streaming response body after timeoutMs', async () => {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(8));
        // Never closes to simulate slow-loris / stalled response body
      },
    });
    const res = new Response(stream);
    await expect(readBodyBufferWithLimit(res, 1024, 50)).rejects.toThrow(TimeoutError);
  });
});
