/**
 * verify_symbol tool handler.
 * Static verification of exported functions, classes, interfaces, and types.
 */

import path from 'node:path';
import { fetchPackageMetadata, PackageVersionMetadata } from '../verify/registry.js';
import { downloadAndExtractTarball, ExtractedPackage, TarballSecurityError } from '../verify/tarball.js';
import { SecurityError, TimeoutError } from '../core/http.js';
import {
  resolveDeclarationEntry,
  analyzeExportedSymbols,
  SymbolKind,
  SymbolAnalysisResult,
} from '../verify/symbols.js';
import { createResult, createUnverifiable, ResultEnvelope } from '../core/result.js';
import { isBlacklistedSecretFile, isValidPackageName } from '../core/limits.js';
import { sanitize } from '../core/sanitize.js';

export interface VerifySymbolInput {
  package: string;
  symbol: string;
  version?: string;
  importPath?: string;
  subpath?: string;
  kind?: 'any' | 'function' | 'class' | 'type' | 'interface' | 'const' | 'variable' | 'enum' | 'namespace';
  ecosystem?: 'npm';
}

export interface VerifySymbolData {
  package: string;
  requestedVersion: string;
  resolvedVersion: string;
  symbol: string;
  importPath: string;
  found: boolean;
  kind: SymbolKind;
  signature: string | null;
  isDeprecated: boolean;
  deprecationMessage: string;
  typesSource?: 'bundled' | string;
  allExportsCount: number;
  availableExports: string[];
}

export interface LoadedDeclarationsResult {
  ok: true;
  pkgName: string;
  resolvedVersion: string;
  importPath: string;
  typesSource: string;
  relativeDeclarationRef: string;
  analysis: SymbolAnalysisResult;
}

export type LoadDeclarationsOutcome =
  | LoadedDeclarationsResult
  | {
      ok: false;
      envelope: ResultEnvelope<VerifySymbolData>;
    };

/**
 * Shared helper that fetches, safely extracts, and analyzes declarations for a package/subpath.
 * Ensures all temporary extraction directories (both primary and @types fallback) are always cleaned up.
 */
export async function loadPackageDeclarations(
  input: {
    package: string;
    symbol: string;
    version?: string;
    importPath?: string;
    subpath?: string;
  },
  toolName: string = 'verify_symbol'
): Promise<LoadDeclarationsOutcome> {
  const pkgName = input.package ? input.package.trim() : '';
  const symbolName = input.symbol ? input.symbol.trim() : '';
  const importPath = (input.importPath || input.subpath || '.').trim() || '.';
  const requestedVersion = input.version || 'latest';

  const makeEmptyData = (resolvedVersion = ''): VerifySymbolData => ({
    package: sanitize(pkgName, 120),
    requestedVersion,
    resolvedVersion,
    symbol: sanitize(symbolName, 120),
    importPath,
    found: false,
    kind: 'unknown',
    signature: null,
    isDeprecated: false,
    deprecationMessage: '',
    allExportsCount: 0,
    availableExports: [],
  });

  if (!pkgName || !symbolName) {
    return {
      ok: false,
      envelope: createUnverifiable(
        toolName,
        'invalid_input',
        'Both package and symbol name are required',
        makeEmptyData()
      ),
    };
  }

  if (
    isBlacklistedSecretFile(pkgName) ||
    !isValidPackageName(pkgName) ||
    importPath.includes('..') ||
    importPath.includes('\\') ||
    importPath.includes('\0')
  ) {
    return {
      ok: false,
      envelope: createUnverifiable(
        toolName,
        'invalid_input',
        `Invalid or restricted package/subpath identifier '${sanitize(pkgName, 100)}'`,
        makeEmptyData()
      ),
    };
  }

  // 1. Fetch package metadata
  const { metadata, status, error } = await fetchPackageMetadata(pkgName);
  if (status === 'not_found' || !metadata) {
    return {
      ok: false,
      envelope: createResult<VerifySymbolData>({
        tool: toolName,
        verdict: 'not_found',
        confidence: 'high',
        data: makeEmptyData(),
        evidence: [
          {
            type: 'registry',
            ref: `https://registry.npmjs.org/${encodeURIComponent(pkgName)}`,
            detail: 'Package not found on npm registry',
          },
        ],
        warnings: [`Package '${pkgName}' does not exist on npm.`],
      }),
    };
  }

  if (status === 'error') {
    return {
      ok: false,
      envelope: createUnverifiable<VerifySymbolData>(
        toolName,
        'network',
        error || 'Failed to fetch package metadata from npm registry',
        makeEmptyData()
      ),
    };
  }

  const distTags = metadata['dist-tags'] || {};
  const latestVersion = distTags.latest || Object.keys(metadata.versions).pop() || '';
  const resolvedVersion =
    input.version && input.version !== 'latest'
      ? distTags[input.version] || input.version
      : latestVersion;

  const versionMeta: PackageVersionMetadata | undefined = metadata.versions[resolvedVersion];
  if (!versionMeta) {
    return {
      ok: false,
      envelope: createResult<VerifySymbolData>({
        tool: toolName,
        verdict: 'not_found',
        confidence: 'high',
        data: makeEmptyData(resolvedVersion),
        evidence: [
          {
            type: 'registry',
            ref: `https://registry.npmjs.org/${encodeURIComponent(pkgName)}`,
            detail: `Version ${resolvedVersion} not found in package releases`,
          },
        ],
        warnings: [`Version '${resolvedVersion}' does not exist for package '${pkgName}'.`],
      }),
    };
  }

  const tarballUrl = versionMeta.dist?.tarball;
  if (!tarballUrl) {
    return {
      ok: false,
      envelope: createUnverifiable<VerifySymbolData>(
        toolName,
        'untyped_exports',
        'No tarball distribution URL available for this package version',
        makeEmptyData(resolvedVersion)
      ),
    };
  }

  const integrity = versionMeta.dist.integrity || versionMeta.dist.shasum;

  // 2. Download and extract declaration files safely
  let extracted: ExtractedPackage;
  try {
    extracted = await downloadAndExtractTarball(tarballUrl, integrity);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    let reason: 'timeout' | 'size_limit' | 'analysis_incomplete' | 'network' = 'network';
    if (err instanceof TimeoutError) {
      reason = 'timeout';
    } else if (err instanceof TarballSecurityError) {
      reason = /limit|exceeds|too many/i.test(message) ? 'size_limit' : 'analysis_incomplete';
    } else if (err instanceof SecurityError) {
      reason = /exceeds limit/i.test(message) ? 'size_limit' : 'network';
    }

    return {
      ok: false,
      envelope: createUnverifiable<VerifySymbolData>(
        toolName,
        reason,
        message,
        makeEmptyData(resolvedVersion)
      ),
    };
  }

  let dtExtracted: ExtractedPackage | null = null;

  try {
    let entryFile = resolveDeclarationEntry(extracted.packageDir, importPath);
    let typesSource = 'bundled';
    let baseExtractedDir = extracted.packageDir;

    // If no declaration in primary package, check @types/<pkg>
    if (!entryFile && !pkgName.startsWith('@types/')) {
      const dtName = pkgName.startsWith('@')
        ? `@types/${pkgName.slice(1).replace('/', '__')}`
        : `@types/${pkgName}`;

      const dtMeta = await fetchPackageMetadata(dtName);
      if (dtMeta.metadata) {
        const dtLatest = dtMeta.metadata['dist-tags']?.latest;
        const dtVer = dtLatest ? dtMeta.metadata.versions[dtLatest] : undefined;
        if (dtVer?.dist?.tarball) {
          try {
            dtExtracted = await downloadAndExtractTarball(
              dtVer.dist.tarball,
              dtVer.dist.integrity || dtVer.dist.shasum
            );
            const dtEntry = resolveDeclarationEntry(dtExtracted.packageDir, importPath);
            if (dtEntry) {
              entryFile = dtEntry;
              typesSource = `${dtName}@${dtLatest}`;
              baseExtractedDir = dtExtracted.packageDir;
            }
          } catch {
            // Fallback @types extraction failed; continue cleanly to no_types check
          }
        }
      }
    }

    if (!entryFile) {
      return {
        ok: false,
        envelope: createUnverifiable<VerifySymbolData>(
          toolName,
          'no_types',
          `Package '${pkgName}@${resolvedVersion}' (subpath '${importPath}') does not provide TypeScript declarations (.d.ts).`,
          makeEmptyData(resolvedVersion)
        ),
      };
    }

    // 4. Run AST analysis using TypeScript compiler API
    const analysis = analyzeExportedSymbols(entryFile);
    const relPath = path.relative(baseExtractedDir, entryFile).replace(/\\/g, '/');
    const relativeDeclarationRef = `${pkgName}@${resolvedVersion}:${relPath}`;

    if (analysis.error) {
      return {
        ok: false,
        envelope: createUnverifiable<VerifySymbolData>(
          toolName,
          'analysis_incomplete',
          `TypeScript AST analysis error: ${analysis.error}`,
          {
            ...makeEmptyData(resolvedVersion),
            typesSource,
            allExportsCount: analysis.allExports.length,
            availableExports: analysis.allExports.slice(0, 30),
          }
        ),
      };
    }

    return {
      ok: true,
      pkgName,
      resolvedVersion,
      importPath,
      typesSource,
      relativeDeclarationRef,
      analysis,
    };
  } finally {
    extracted.cleanup();
    if (dtExtracted) {
      dtExtracted.cleanup();
    }
  }
}

export async function handleVerifySymbol(
  input: VerifySymbolInput
): Promise<ResultEnvelope<VerifySymbolData>> {
  const symbolName = input.symbol ? input.symbol.trim() : '';
  const loaded = await loadPackageDeclarations(input, 'verify_symbol');

  if (!loaded.ok) {
    return loaded.envelope;
  }

  const { pkgName, resolvedVersion, importPath, typesSource, relativeDeclarationRef, analysis } =
    loaded;
  const matched = analysis.symbols.get(symbolName);
  const requestedKind = input.kind && input.kind !== 'any' ? input.kind : null;
  const normalizedRequestedKind = requestedKind === 'const' ? 'variable' : requestedKind;
  const kindMatches =
    !normalizedRequestedKind || !matched || matched.kind === normalizedRequestedKind;

  const found = !!matched && kindMatches;
  const verdict = found ? 'verified' : 'not_found';
  const warnings: string[] = [];

  if (matched && !kindMatches) {
    warnings.push(
      `Symbol '${symbolName}' exists in '${pkgName}' as kind '${matched.kind}', not '${requestedKind}'.`
    );
  }

  return createResult<VerifySymbolData>({
    tool: 'verify_symbol',
    verdict,
    confidence: 'high',
    data: {
      package: pkgName,
      requestedVersion: input.version || 'latest',
      resolvedVersion,
      symbol: symbolName,
      importPath,
      found,
      kind: matched?.kind || 'unknown',
      signature: matched?.signature || null,
      isDeprecated: matched?.isDeprecated || false,
      deprecationMessage: matched?.deprecationMessage || '',
      typesSource,
      allExportsCount: analysis.allExports.length,
      availableExports: analysis.allExports.slice(0, 50),
    },
    evidence: [
      {
        type: 'declaration',
        ref: relativeDeclarationRef,
        detail: found
          ? `Symbol '${symbolName}' (${matched?.kind}) verified in TypeScript declarations (${typesSource})`
          : `Exhaustive declaration analysis completed (${typesSource}). Symbol '${symbolName}'${
              requestedKind ? ` (kind: ${requestedKind})` : ''
            } is not exported from '${pkgName}'`,
      },
    ],
    warnings,
  });
}
