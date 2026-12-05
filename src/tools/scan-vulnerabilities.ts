/**
 * scan_vulnerabilities tool handler.
 * Queries official OSV advisory database (api.osv.dev).
 * Enforces host allowlisting, size caps, and input validation.
 */

import { safeFetch, readBodyBufferWithLimit } from '../core/http.js';
import { sanitize } from '../core/sanitize.js';
import { createResult, createUnverifiable, ResultEnvelope } from '../core/result.js';
import { isBlacklistedSecretFile, isValidPackageName, LIMITS } from '../core/limits.js';
import { fetchPackageMetadata } from '../verify/registry.js';

export interface ScanVulnerabilitiesInput {
  package: string;
  version?: string;
  ecosystem?: 'npm';
}

export interface AdvisoryItem {
  id: string;
  summary: string;
  severity: string;
  aliases: string[];
  fixedIn: string[];
  url: string;
}

export interface ScanVulnerabilitiesData {
  package: string;
  version: string;
  ecosystem: 'npm';
  hasVulnerabilities: boolean;
  advisoryCount: number;
  advisories: AdvisoryItem[];
}

export async function handleScanVulnerabilities(
  input: ScanVulnerabilitiesInput
): Promise<ResultEnvelope<ScanVulnerabilitiesData>> {
  const pkgName = input.package ? input.package.trim() : '';
  let version = input.version ? input.version.trim() : '';
  const ecosystem = 'npm';

  if (!pkgName || isBlacklistedSecretFile(pkgName) || !isValidPackageName(pkgName)) {
    return createUnverifiable(
      'scan_vulnerabilities',
      'invalid_input',
      'A valid npm package name is required for vulnerability scanning',
      {
        package: sanitize(pkgName, 100),
        version,
        ecosystem,
        hasVulnerabilities: false,
        advisoryCount: 0,
        advisories: [],
      }
    );
  }

  // If version is omitted or 'latest', resolve exact latest semver from npm registry
  if (!version || version === 'latest') {
    const metaRes = await fetchPackageMetadata(pkgName);
    if (metaRes.status === 'not_found' || !metaRes.metadata) {
      return createResult<ScanVulnerabilitiesData>({
        tool: 'scan_vulnerabilities',
        verdict: 'not_found',
        confidence: 'high',
        data: {
          package: pkgName,
          version: version || 'latest',
          ecosystem,
          hasVulnerabilities: false,
          advisoryCount: 0,
          advisories: [],
        },
        evidence: [
          {
            type: 'registry',
            ref: `https://registry.npmjs.org/${encodeURIComponent(pkgName)}`,
            detail: 'Package not found on npm registry to resolve latest version',
          },
        ],
        warnings: [`Package '${pkgName}' was not found on npm.`],
      });
    }

    if (metaRes.status === 'error') {
      return createUnverifiable<ScanVulnerabilitiesData>(
        'scan_vulnerabilities',
        'network',
        metaRes.error || 'Failed to resolve latest version from npm registry',
        {
          package: pkgName,
          version: version || 'latest',
          ecosystem,
          hasVulnerabilities: false,
          advisoryCount: 0,
          advisories: [],
        }
      );
    }

    version =
      metaRes.metadata['dist-tags']?.latest ||
      Object.keys(metaRes.metadata.versions).pop() ||
      '';

    if (!version) {
      return createUnverifiable<ScanVulnerabilitiesData>(
        'scan_vulnerabilities',
        'analysis_incomplete',
        'Could not resolve a published version for vulnerability scanning',
        {
          package: pkgName,
          version: '',
          ecosystem,
          hasVulnerabilities: false,
          advisoryCount: 0,
          advisories: [],
        }
      );
    }
  }

  const queryUrl = 'https://api.osv.dev/v1/query';

  try {
    const response = await safeFetch(queryUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      maxBytes: LIMITS.MAX_JSON_RESPONSE_BYTES,
      body: JSON.stringify({
        package: {
          name: pkgName,
          ecosystem: 'npm',
        },
        version,
      }),
    });

    if (!response.ok) {
      return createUnverifiable<ScanVulnerabilitiesData>(
        'scan_vulnerabilities',
        response.status === 429 ? 'rate_limited' : 'network',
        `OSV database returned HTTP status ${response.status}`,
        {
          package: pkgName,
          version,
          ecosystem,
          hasVulnerabilities: false,
          advisoryCount: 0,
          advisories: [],
        }
      );
    }

    const buf = await readBodyBufferWithLimit(response, LIMITS.MAX_JSON_RESPONSE_BYTES);
    const json = JSON.parse(buf.toString('utf-8')) as { vulns?: Array<Record<string, unknown>> };
    const rawVulns = json.vulns || [];

    const advisories: AdvisoryItem[] = rawVulns.map((v) => {
      const id = sanitize(String(v.id || 'UNKNOWN'), 60);
      const summary =
        typeof v.summary === 'string' ? sanitize(v.summary, 300) : 'No summary provided';
      const aliases = Array.isArray(v.aliases)
        ? v.aliases.slice(0, 10).map((a) => sanitize(String(a), 60))
        : [];

      // Extract fixed versions if present
      const fixedInSet = new Set<string>();
      if (Array.isArray(v.affected)) {
        for (const aff of v.affected) {
          if (aff && typeof aff === 'object' && Array.isArray((aff as Record<string, unknown>).ranges)) {
            for (const rng of (aff as Record<string, unknown>).ranges as Array<Record<string, unknown>>) {
              if (Array.isArray(rng.events)) {
                for (const ev of rng.events as Array<Record<string, unknown>>) {
                  if (typeof ev.fixed === 'string') {
                    fixedInSet.add(sanitize(ev.fixed, 50));
                  }
                }
              }
            }
          }
        }
      }

      // Determine severity from database scores
      let severity = 'UNKNOWN';
      if (Array.isArray(v.severity) && v.severity.length > 0) {
        const firstSev = v.severity[0] as Record<string, unknown>;
        severity = String(firstSev?.score || 'UNKNOWN');
      } else if (v.database_specific && typeof v.database_specific === 'object') {
        const dbSpecific = v.database_specific as Record<string, unknown>;
        if (typeof dbSpecific.severity === 'string') {
          severity = dbSpecific.severity;
        }
      }

      return {
        id,
        summary,
        severity: sanitize(severity, 50),
        aliases,
        fixedIn: Array.from(fixedInSet).slice(0, 5),
        url: `https://osv.dev/vulnerability/${encodeURIComponent(id)}`,
      };
    });

    const hasVulnerabilities = advisories.length > 0;

    return createResult<ScanVulnerabilitiesData>({
      tool: 'scan_vulnerabilities',
      verdict: 'verified',
      confidence: 'high',
      data: {
        package: pkgName,
        version,
        ecosystem,
        hasVulnerabilities,
        advisoryCount: advisories.length,
        advisories,
      },
      evidence: [
        {
          type: 'advisory-db',
          ref: queryUrl,
          detail: hasVulnerabilities
            ? `Found ${advisories.length} known security advisories in OSV database for ${pkgName}@${version}`
            : `Queried OSV advisory database: no known advisories found for ${pkgName}@${version}`,
        },
      ],
      warnings: hasVulnerabilities
        ? [`Known security vulnerabilities reported for ${pkgName}@${version}. Review advisories.`]
        : [],
    });
  } catch (err: unknown) {
    return createUnverifiable<ScanVulnerabilitiesData>(
      'scan_vulnerabilities',
      'network',
      err instanceof Error ? err.message : String(err),
      {
        package: pkgName,
        version,
        ecosystem,
        hasVulnerabilities: false,
        advisoryCount: 0,
        advisories: [],
      }
    );
  }
}
