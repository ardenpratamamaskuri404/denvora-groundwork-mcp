/**
 * Security thresholds, limits, and blacklists.
 * Aligned with SECURITY.md and denvora-ai-skills Secret & Privacy Shield.
 */

export const ALLOWLISTED_HOSTS = new Set([
  'registry.npmjs.org',
  'api.osv.dev',
]);

export const LIMITS = {
  HTTP_TIMEOUT_MS: 8_000,
  TOOL_EXECUTION_BUDGET_MS: 15_000,
  MAX_REDIRECTS: 3,
  MAX_JSON_RESPONSE_BYTES: 10 * 1024 * 1024,    // 10 MB
  MAX_COMPRESSED_TARBALL_BYTES: 15 * 1024 * 1024, // 15 MB
  MAX_EXTRACTED_BYTES: 50 * 1024 * 1024,          // 50 MB
  MAX_DECLARATION_FILES: 500,
  MAX_SINGLE_DECLARATION_BYTES: 3 * 1024 * 1024,  // 3 MB
  MAX_BATCH_PACKAGES: 30,

  MAX_MESSAGE_CHARS: 500,
  MAX_SIGNATURE_CHARS: 1_000,
  MAX_ADVISORY_SUMMARY_CHARS: 500,
  MAX_WARNING_CHARS: 300,
} as const;

/**
 * Secret & Privacy Shield Blacklist patterns.
 * Tools strictly refuse to read or process files matching these names or extensions.
 */
export const SECRET_FILE_PATTERNS = [
  /^\.env(\..+)?$/i,
  /^\.envrc$/i,
  /^credentials(\..+)?$/i,
  /^client_secrets.*\.json$/i,
  /^service-account.*\.json$/i,
  /^secrets?\.(json|ya?ml|toml|ini)$/i,
  /^(auth|token|oauth)\.json$/i,
  /^\.?git-credentials$/i,
  /^\.?npmrc$/i,
  /^\.?yarnrc(\.yml)?$/i,
  /^\.?netrc$/i,
  /^\.?htpasswd$/i,
  /^\.?pgpass$/i,
  /^\.?my\.cnf$/i,
  /^kubeconfig$/i,
  /^id_[a-zA-Z0-9_-]+$/i,
  /\.pem$/i,
  /\.key$/i,
  /\.keystore$/i,
  /\.jks$/i,
  /\.pfx$/i,
  /\.p12$/i,
  /\.secret$/i,
  /\.token$/i,
  /^\.aws$/i,
  /^\.ssh$/i,
  /^\.gnupg$/i,
  /^\.kube$/i,
  /^\.docker$/i,
];

/**
 * Checks if a filename or path targets a blacklisted credential/secret file.
 */
export function isBlacklistedSecretFile(filePath: string): boolean {
  if (!filePath || typeof filePath !== 'string') return false;
  if (filePath.includes('\0')) return true;

  const normalized = filePath.replace(/\\/g, '/').toLowerCase();

  // Check any segment of the path against blacklist
  const segments = normalized.split('/').filter(Boolean);
  for (const seg of segments) {
    if (SECRET_FILE_PATTERNS.some((pattern) => pattern.test(seg))) {
      return true;
    }
  }

  // Check full path for dangerous system/credential directories
  if (
    normalized.includes('/.ssh/') ||
    normalized.includes('/.aws/') ||
    normalized.includes('/.gnupg/') ||
    normalized.includes('/.kube/') ||
    normalized.includes('/.docker/') ||
    normalized.endsWith('/.ssh') ||
    normalized.endsWith('/.aws') ||
    normalized.endsWith('/.gnupg') ||
    normalized.endsWith('/.kube') ||
    normalized.endsWith('/.docker')
  ) {
    return true;
  }

  return false;
}

/**
 * Validates npm package name format (prevents directory traversal attacks like ../../.env).
 */
export const PACKAGE_NAME_REGEX = /^(?:@[a-zA-Z0-9_.-]+\/)?[a-zA-Z0-9_.-]+$/;

export function isValidPackageName(pkg: string): boolean {
  if (!pkg || typeof pkg !== 'string') return false;
  const trimmed = pkg.trim();
  if (trimmed.length === 0 || trimmed.length > 214) return false;
  if (
    trimmed.includes('..') ||
    trimmed.includes('\\') ||
    trimmed.includes(':') ||
    trimmed.includes('\0') ||
    trimmed.startsWith('.')
  ) {
    return false;
  }
  return PACKAGE_NAME_REGEX.test(trimmed);
}

/**
 * Checks whether a resolved path stays strictly inside (or equal to) a resolved root directory.
 */
export function isPathWithinRoot(targetPath: string, rootPath: string, sep: string = '/'): boolean {
  if (targetPath === rootPath) return true;
  const prefix = rootPath.endsWith(sep) ? rootPath : rootPath + sep;
  return targetPath.startsWith(prefix);
}
