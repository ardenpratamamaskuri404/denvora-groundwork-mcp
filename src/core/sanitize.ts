import { LIMITS } from './limits.js';

/**
 * Common regex patterns for credentials, tokens, URI passwords, and private keys.
 */
const SECRET_PATTERNS: Array<{ pattern: RegExp; isKeyValue?: boolean; isUriCreds?: boolean }> = [
  // OpenAI, Anthropic, Stripe secret keys
  { pattern: /(?:sk|pk|rk)[_-](?:live|test|proj|ant)?[a-zA-Z0-9_\-]{20,}/g },
  // GitHub Personal Access Tokens (classic & fine-grained)
  { pattern: /(?:gh[pousr]_[a-zA-Z0-9]{36,}|github_pat_[a-zA-Z0-9_]{22,})/g },
  // AWS Access Key ID
  { pattern: /(?:AKIA|ABIA|ACCA|ASIA)[0-9A-Z]{16}/g },
  // Google / Gemini API keys
  { pattern: /AIza[0-9A-Za-z\-_]{35}/g },
  // npm access tokens
  { pattern: /npm_[a-zA-Z0-9]{36,}/g },
  // Slack tokens
  { pattern: /xox[baprs]-[0-9a-zA-Z-]{10,}/g },
  // JWT tokens (header.payload.signature)
  { pattern: /eyJ[a-zA-Z0-9_-]{10,}\.eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}/g },
  // Bearer / Basic tokens in headers or text
  { pattern: /(?:Bearer|Basic)\s+[a-zA-Z0-9_\-\.=+/]{20,}/gi },
  // Embedded credentials inside database/HTTP URLs (e.g. postgres://user:pass@host)
  { pattern: /([a-zA-Z][a-zA-Z0-9+.-]*:\/\/)([^:\s/@]+):([^@\s]+)@/g, isUriCreds: true },
  // Generic password/api-key assignments
  {
    pattern: /(?:password|passwd|api_key|apikey|secret|client_secret|access_token|refresh_token|token|auth_token|private_key)\s*[:=]\s*["']?([^\s"';&]+)["']?/gi,
    isKeyValue: true,
  },
  // Private Key blocks
  { pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g },
];

/**
 * Redacts known secret patterns from text, replacing them with [REDACTED_SECRET].
 */
export function redactSecrets(text: string): string {
  if (!text) return text;
  let result = text;

  for (const { pattern, isKeyValue, isUriCreds } of SECRET_PATTERNS) {
    const regex = new RegExp(pattern.source, pattern.flags);
    result = result.replace(regex, (match, g1) => {
      if (isUriCreds && g1) {
        return `${g1}[REDACTED_SECRET]@`;
      }
      if (isKeyValue) {
        const sepIdx = match.search(/[:=]/);
        if (sepIdx > 0) {
          return `${match.slice(0, sepIdx).trim()}=[REDACTED_SECRET]`;
        }
      }
      return '[REDACTED_SECRET]';
    });
  }

  return result;
}

/**
 * Masks local machine paths / home directories in external-facing strings
 * so OS usernames and local directory structures are not accidentally leaked.
 */
export function redactLocalPaths(text: string): string {
  if (!text) return text;
  return text
    .replace(/[A-Za-z]:\\Users\\[^\\\/\s]+/gi, '~')
    .replace(/\/(?:Users|home)\/[^\/\s]+/g, '~');
}

/**
 * Strips dangerous invisible characters:
 * - Null bytes (\0)
 * - Control characters (0x00 - 0x1F except \n, \r, \t)
 * - Directional override / bidi characters (U+202A to U+202E, U+2066 to U+2069)
 * - Zero-width characters (U+200B to U+200D, U+FEFF)
 */
export function stripDangerousCharacters(text: string): string {
  if (!text) return text;

  return text
    // Replace null bytes
    .replace(/\0/g, '')
    // Remove bidi overrides and zero-width characters
    .replace(/[\u200B-\u200D\uFEFF\u202A-\u202E\u2066-\u2069]/g, '')
    // Remove non-standard control characters (keep \t, \n, \r)
    .replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
}

/**
 * Truncates text cleanly to a maximum length, appending '...' if truncated.
 */
export function truncate(text: string, maxLength: number): string {
  if (!text || text.length <= maxLength) return text;
  if (maxLength <= 3) return text.slice(0, maxLength);
  return `${text.slice(0, maxLength - 3)}...`;
}

/**
 * Complete sanitization pipeline:
 * 1. Redacts credentials
 * 2. Strips bidi and invisible control characters
 * 3. Truncates to max allowed length
 */
export function sanitize(text: string, maxLength: number = LIMITS.MAX_MESSAGE_CHARS): string {
  if (typeof text !== 'string') return '';
  const redacted = redactSecrets(text);
  const stripped = stripDangerousCharacters(redacted);
  return truncate(stripped.trim(), maxLength);
}

/**
 * Strip comments from TypeScript declaration signatures (JSDoc, block and line comments).
 */
export function stripCommentsFromSignature(signature: string): string {
  if (!signature) return '';
  return signature
    // Remove multi-line and JSDoc comments
    .replace(/\/\*[\s\S]*?\*\//g, '')
    // Remove single-line comments
    .replace(/\/\/.*$/gm, '')
    // Normalize extra whitespace
    .replace(/\s+/g, ' ')
    .trim();
}
