/**
 * verify_project tool handler.
 * Read-only project dependency health & security audit for local Node/TypeScript projects.
 * Enforces Secret & Privacy Shield, symlink containment, and strict batch bounds.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  isBlacklistedSecretFile,
  isPathWithinRoot,
  isValidPackageName,
  LIMITS,
} from '../core/limits.js';
import { safeFetch, readBodyBufferWithLimit } from '../core/http.js';
import { checkTyposquat } from '../verify/typosquat.js';
import {
  createResult,
  createUnverifiable,
  createInvalidInput,
  ResultEnvelope,
} from '../core/result.js';
import { sanitize } from '../core/sanitize.js';

export interface VerifyProjectInput {
  projectRoot?: string;
  includeDev?: boolean;
  checkVulnerabilities?: boolean;
  maxPackages?: number;
}

export interface ProjectDependencyCheck {
  package: string;
  section: 'dependencies' | 'devDependencies';
  declaredRange: string;
  installed: boolean;
  installedVersion: string | null;
  lookalikeFlag: boolean;
  lookalikeSimilarTo: string[];
  vulnerabilityCount: number;
  advisoryIds: string[];
}

export interface VerifyProjectData {
  projectName: string;
  totalDeclared: number;
  auditedCount: number;
  missingCount: number;
  typosquatAlertCount: number;
  vulnerablePackageCount: number;
  dependencies: ProjectDependencyCheck[];
}

export async function handleVerifyProject(
  input: VerifyProjectInput
): Promise<ResultEnvelope<VerifyProjectData>> {
  const rootDir = path.resolve(input.projectRoot || process.cwd());
  const includeDev = input.includeDev !== false;
  const checkVulnerabilities = input.checkVulnerabilities === true;
  const maxPackages = Math.min(Math.max(input.maxPackages || 20, 1), LIMITS.MAX_BATCH_PACKAGES);

  // 1. Secret Shield boundary check
  if (isBlacklistedSecretFile(rootDir)) {
    return createInvalidInput(
      'verify_project',
      'projectRoot targets a blacklisted secret or credential directory'
    ) as unknown as ResultEnvelope<VerifyProjectData>;
  }

  const rootPkgJsonPath = path.join(rootDir, 'package.json');
  if (!fs.existsSync(rootPkgJsonPath)) {
    return createUnverifiable<VerifyProjectData>(
      'verify_project',
      'not_installed',
      'No package.json found in projectRoot',
      {
        projectName: '',
        totalDeclared: 0,
        auditedCount: 0,
        missingCount: 0,
        typosquatAlertCount: 0,
        vulnerablePackageCount: 0,
        dependencies: [],
      }
    );
  }

  let realRootDir: string;
  let realPkgJson: string;
  try {
    realRootDir = fs.realpathSync(rootDir);
    realPkgJson = fs.realpathSync(rootPkgJsonPath);
    if (isBlacklistedSecretFile(realPkgJson) || !isPathWithinRoot(realPkgJson, realRootDir, path.sep)) {
      return createInvalidInput(
        'verify_project',
        'package.json resolves outside projectRoot boundary'
      ) as unknown as ResultEnvelope<VerifyProjectData>;
    }
  } catch {
    return createInvalidInput(
      'verify_project',
      'Failed to safely resolve projectRoot'
    ) as unknown as ResultEnvelope<VerifyProjectData>;
  }

  let parsedPkg: {
    name?: string;
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };

  try {
    parsedPkg = JSON.parse(fs.readFileSync(realPkgJson, 'utf-8'));
  } catch {
    return createUnverifiable<VerifyProjectData>(
      'verify_project',
      'analysis_incomplete',
      'Failed to parse package.json in projectRoot',
      {
        projectName: '',
        totalDeclared: 0,
        auditedCount: 0,
        missingCount: 0,
        typosquatAlertCount: 0,
        vulnerablePackageCount: 0,
        dependencies: [],
      }
    );
  }

  const allEntries: Array<{
    name: string;
    section: 'dependencies' | 'devDependencies';
    declaredRange: string;
  }> = [];

  if (parsedPkg.dependencies && typeof parsedPkg.dependencies === 'object') {
    for (const [name, range] of Object.entries(parsedPkg.dependencies)) {
      allEntries.push({ name, section: 'dependencies', declaredRange: String(range) });
    }
  }
  if (includeDev && parsedPkg.devDependencies && typeof parsedPkg.devDependencies === 'object') {
    for (const [name, range] of Object.entries(parsedPkg.devDependencies)) {
      allEntries.push({ name, section: 'devDependencies', declaredRange: String(range) });
    }
  }

  const sliced = allEntries.slice(0, maxPackages);
  const warnings: string[] = [];

  if (allEntries.length > maxPackages) {
    warnings.push(
      `Audited first ${maxPackages} of ${allEntries.length} declared packages (capped at ${LIMITS.MAX_BATCH_PACKAGES}).`
    );
  }

  const expectedNodeModules = path.join(rootDir, 'node_modules');
  const results: ProjectDependencyCheck[] = [];

  for (const item of sliced) {
    if (isBlacklistedSecretFile(item.name) || !isValidPackageName(item.name)) {
      warnings.push(`Skipped invalid or restricted package identifier '${sanitize(item.name, 80)}'.`);
      continue;
    }

    const lookalike = checkTyposquat(item.name);
    if (lookalike.flag) {
      warnings.push(
        `Possible typosquat '${item.name}' (similar to: ${lookalike.similarTo.join(', ')})`
      );
    }

    let installed = false;
    let installedVersion: string | null = null;
    const pkgDir = path.resolve(expectedNodeModules, item.name);
    const pkgJsonFile = path.join(pkgDir, 'package.json');

    if (
      isPathWithinRoot(pkgDir, expectedNodeModules, path.sep) &&
      fs.existsSync(pkgJsonFile)
    ) {
      try {
        const realDepPkgJson = fs.realpathSync(pkgJsonFile);
        if (
          !isBlacklistedSecretFile(realDepPkgJson) &&
          isPathWithinRoot(realDepPkgJson, realRootDir, path.sep)
        ) {
          const pkgMeta = JSON.parse(fs.readFileSync(realDepPkgJson, 'utf-8')) as { version?: string };
          installed = true;
          installedVersion = pkgMeta.version || null;
        }
      } catch {
        installed = false;
      }
    }

    results.push({
      package: item.name,
      section: item.section,
      declaredRange: sanitize(item.declaredRange, 60),
      installed,
      installedVersion,
      lookalikeFlag: lookalike.flag,
      lookalikeSimilarTo: lookalike.similarTo,
      vulnerabilityCount: 0,
      advisoryIds: [],
    });
  }

  // Optional batch OSV vulnerability query for packages with known installed versions
  if (checkVulnerabilities) {
    const queryItems = results
      .map((r, idx) => ({ r, idx }))
      .filter(({ r }) => r.installed && r.installedVersion);

    if (queryItems.length > 0) {
      try {
        const batchUrl = 'https://api.osv.dev/v1/querybatch';
        const response = await safeFetch(batchUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          maxBytes: LIMITS.MAX_JSON_RESPONSE_BYTES,
          body: JSON.stringify({
            queries: queryItems.map(({ r }) => ({
              package: { name: r.package, ecosystem: 'npm' },
              version: r.installedVersion,
            })),
          }),
        });

        if (response.ok) {
          const buf = await readBodyBufferWithLimit(response, LIMITS.MAX_JSON_RESPONSE_BYTES);
          const batchJson = JSON.parse(buf.toString('utf-8')) as {
            results?: Array<{ vulns?: Array<{ id?: string }> }>;
          };
          const batchResults = batchJson.results || [];
          queryItems.forEach(({ r }, bIdx) => {
            const vulns = batchResults[bIdx]?.vulns || [];
            r.vulnerabilityCount = vulns.length;
            r.advisoryIds = vulns.slice(0, 10).map((v) => sanitize(String(v.id || 'UNKNOWN'), 60));
            if (vulns.length > 0) {
              warnings.push(
                `${r.package}@${r.installedVersion} has ${vulns.length} advisory item(s): ${r.advisoryIds.join(', ')}`
              );
            }
          });
        } else {
          warnings.push(`Batch OSV vulnerability scan returned HTTP ${response.status}; skipped.`);
        }
      } catch (err: unknown) {
        warnings.push(
          `Batch OSV vulnerability scan unavailable: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    }
  }

  const missingCount = results.filter((r) => !r.installed).length;
  const typosquatAlertCount = results.filter((r) => r.lookalikeFlag).length;
  const vulnerablePackageCount = results.filter((r) => r.vulnerabilityCount > 0).length;

  return createResult<VerifyProjectData>({
    tool: 'verify_project',
    verdict: 'verified',
    confidence: 'high',
    data: {
      projectName: sanitize(String(parsedPkg.name || 'unnamed-project'), 120),
      totalDeclared: allEntries.length,
      auditedCount: results.length,
      missingCount,
      typosquatAlertCount,
      vulnerablePackageCount,
      dependencies: results,
    },
    evidence: [
      {
        type: 'project-file',
        ref: 'package.json',
        detail: `Audited ${results.length}/${allEntries.length} dependencies (${missingCount} missing in node_modules, ${typosquatAlertCount} typosquat alert(s), ${vulnerablePackageCount} vulnerable)`,
      },
    ],
    warnings,
  });
}
