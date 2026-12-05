/**
 * Safe HTTP client with strict host allowlisting, redirect caps, size caps, and timeouts.
 * Aligned with SECURITY.md.
 */

import { ALLOWLISTED_HOSTS, LIMITS } from './limits.js';

export class SecurityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SecurityError';
  }
}

export class TimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TimeoutError';
  }
}

export interface SafeFetchOptions extends RequestInit {
  timeoutMs?: number;
  maxBytes?: number;
}

/**
 * Validates whether a target URL is strictly allowlisted and free of credential smuggling or custom ports.
 */
export function validateUrl(targetUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(targetUrl);
  } catch {
    throw new SecurityError(`Invalid URL provided: ${targetUrl}`);
  }

  if (parsed.protocol !== 'https:') {
    throw new SecurityError(`Insecure protocol '${parsed.protocol}'. Groundwork requires HTTPS.`);
  }

  if (parsed.username || parsed.password) {
    throw new SecurityError('URL must not contain embedded credentials.');
  }

  if (parsed.port !== '') {
    throw new SecurityError(`Non-standard port '${parsed.port}' is not permitted.`);
  }

  if (!ALLOWLISTED_HOSTS.has(parsed.hostname)) {
    throw new SecurityError(
      `Host '${parsed.hostname}' is not in the allowlist. Only official registries are permitted.`
    );
  }

  return parsed;
}

/**
 * Reads response body up to a strict byte limit and timeout even when Content-Length header is omitted.
 */
export async function readBodyBufferWithLimit(
  response: Response,
  maxBytes: number = LIMITS.MAX_JSON_RESPONSE_BYTES,
  timeoutMs: number = LIMITS.HTTP_TIMEOUT_MS
): Promise<Buffer> {
  const contentLength = response.headers.get('content-length');
  if (contentLength) {
    const declared = parseInt(contentLength, 10);
    if (!isNaN(declared) && declared > maxBytes) {
      throw new SecurityError(
        `Response content length (${declared} bytes) exceeds limit (${maxBytes} bytes).`
      );
    }
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  let timedOut = false;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      timedOut = true;
      reject(new TimeoutError(`Response body read timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });

  if (!response.body) {
    try {
      const ab = await Promise.race([response.arrayBuffer(), timeoutPromise]);
      if (ab.byteLength > maxBytes) {
        throw new SecurityError(
          `Response body (${ab.byteLength} bytes) exceeds limit (${maxBytes} bytes).`
        );
      }
      return Buffer.from(ab);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    const readLoop = async (): Promise<Buffer> => {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          totalBytes += value.byteLength;
          if (totalBytes > maxBytes) {
            await reader.cancel().catch(() => {});
            throw new SecurityError(
              `Streaming response exceeded maximum byte limit (${maxBytes} bytes).`
            );
          }
          chunks.push(value);
        }
      }
      return Buffer.concat(chunks);
    };

    return await Promise.race([readLoop(), timeoutPromise]);
  } catch (err) {
    if (timedOut) {
      await reader.cancel().catch(() => {});
    }
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
    try {
      reader.releaseLock();
    } catch {
      // Lock may already be released after cancel
    }
  }
}

/**
 * Safe fetch implementation with allowlist check, redirect caps, timeout, and response size guards.
 */
export async function safeFetch(
  targetUrl: string,
  options: SafeFetchOptions = {},
  redirectDepth: number = 0
): Promise<Response> {
  const parsed = validateUrl(targetUrl);
  const timeoutMs = options.timeoutMs ?? LIMITS.HTTP_TIMEOUT_MS;

  if (redirectDepth > LIMITS.MAX_REDIRECTS) {
    throw new SecurityError(`Exceeded maximum safe redirects (${LIMITS.MAX_REDIRECTS}).`);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new TimeoutError(`Request to ${parsed.hostname} timed out after ${timeoutMs}ms`));
  }, timeoutMs);

  try {
    const headers = new Headers(options.headers);
    if (!headers.has('User-Agent')) {
      headers.set(
        'User-Agent',
        'denvora-groundwork/0.2.0 (+https://github.com/ardenpratamamaskuri404/denvora-groundwork-mcp)'
      );
    }

    const response = await fetch(parsed.toString(), {
      ...options,
      headers,
      signal: controller.signal,
      redirect: 'manual', // Manually inspect redirects to ensure target host remains allowlisted
    });

    // Check redirects
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      await response.body?.cancel().catch(() => {});
      if (!location) {
        throw new SecurityError('Redirect response without location header.');
      }
      const redirectUrl = validateUrl(new URL(location, parsed.toString()).toString());
      return safeFetch(redirectUrl.toString(), { ...options, timeoutMs }, redirectDepth + 1);
    }

    // Check Content-Length if available
    const contentLength = response.headers.get('content-length');
    const maxBytes = options.maxBytes ?? LIMITS.MAX_JSON_RESPONSE_BYTES;
    if (contentLength) {
      const bytes = parseInt(contentLength, 10);
      if (!isNaN(bytes) && bytes > maxBytes) {
        throw new SecurityError(
          `Response content length (${bytes} bytes) exceeds limit (${maxBytes} bytes).`
        );
      }
    }

    return response;
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new TimeoutError(`Request timed out after ${timeoutMs}ms`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
