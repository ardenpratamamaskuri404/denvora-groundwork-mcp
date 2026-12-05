/**
 * verify_installed tool handler.
 * Verifies packages and symbols actually installed in the local project.
 * Enforces Secret & Privacy Shield, symlink containment, and read-only safety.
 */

import fs from 'node:fs';
import path from 'node:path';
import { isBlacklistedSecretFile, isPathWithinRoot, isValidPackageName } from '../core/limits.js';
import { resolveDeclarationEntry, analyzeExportedSymbols, SymbolKind } from '../verify/symbols.js';
import { createResult, createUnverifiable, createInvalidInput, ResultEnvelope } from '../core/result.js';
import { redactLocalPaths, sanitize } from '../core/sanitize.js';

export interface VerifyInstalledInput {
  package: string;
  symbol?: string;
  projectRoot?: string;
  importPath?: string;
  subpath?: string;
}

export interface VerifyInstalledData {
  package: string;
  installedVersion: string | null;
  declaredRange: string | null;
  lockfileVersion: string | null;
  matchesDeclared: boolean | null;
  isInstalled: boolean;
  importPath: string;
  symbolChecked?: string;
  symbolFound?: boolean;
  symbolKind?: SymbolKind;
  symbolSignature?: string | null;
  declarationFile?: string | null;
  allExportsCount?: number;
}

function readSafeJsonFile<T>(filePath: string, realRootDir: string): T | null {
  if (!fs.existsSync(filePath)) return null;
  try {
    const realFile = fs.realpathSync(filePath);
    if (
      isBlacklistedSecretFile(realFile) ||
      !isPathWithinRoot(realFile, realRootDir, path.sep)
    ) {
      return null;
    }
    const stat = fs.statSync(realFile);
    if (stat.size > 15 * 1024 * 1024) return null; // Protect memory on huge files
    return JSON.parse(fs.readFileSync(realFile, 'utf-8')) as T;
  } catch {
    return null;
  }
}

function readDeclaredRange(rootDir: string, realRootDir: string, pkgName: string): string | null {
  const parsed = readSafeJsonFile<Record<string, unknown>>(path.join(rootDir, 'package.json'), realRootDir);
  if (!parsed) return null;
  const depGroups = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];
  for (const grp of depGroups) {
    const obj = parsed[grp] as Record<string, unknown> | undefined;
    if (obj && typeof obj[pkgName] === 'string') {
      return obj[pkgName] as string;
    }
  }
  return null;
}

function readLockfileVersion(rootDir: string, realRootDir: string, pkgName: string): string | null {
  const parsed = readSafeJsonFile<{
    packages?: Record<string, { version?: string }>;
    dependencies?: Record<string, { version?: string }>;
  }>(path.join(rootDir, 'package-lock.json'), realRootDir);
  if (!parsed) return null;

  const key = `node_modules/${pkgName}`;
  if (parsed.packages?.[key]?.version) {
    return parsed.packages[key].version ?? null;
  }
  if (parsed.dependencies?.[pkgName]?.version) {
    return parsed.dependencies[pkgName].version ?? null;
  }
  return null;
}

function checkVersionMatchesRange(installed: string | null, range: string | null): boolean | null {
  if (!installed || !range) return null;
  const cleanRange = range.trim();
  if (cleanRange === '*' || cleanRange === 'latest') return true;
  if (cleanRange === installed) return true;

  const instParts = installed.split(/[.-]/).slice(0, 3).map(Number);
  const match = cleanRange.match(/^(\^|~|>=|=)?\s*(\d+)\.(\d+)\.(\d+)/);
  if (!match || instParts.some(Number.isNaN)) return null;

  const op = match[1] || '=';
  const maj = Number(match[2]);
  const min = Number(match[3]);
  const pat = Number(match[4]);

  const iMaj = instParts[0] ?? 0;
  const iMin = instParts[1] ?? 0;
  const iPat = instParts[2] ?? 0;

  if (op === '^') {
    if (maj === 0) return iMaj === 0 && iMin === min && iPat >= pat;
    return iMaj === maj && (iMin > min || (iMin === min && iPat >= pat));
  }
  if (op === '~') {
    return iMaj === maj && iMin === min && iPat >= pat;
  }
  if (op === '>=') {
    if (iMaj !== maj) return iMaj > maj;
    if (iMin !== min) return iMin > min;
    return iPat >= pat;
  }
  return iMaj === maj && iMin === min && iPat === pat;
}

export async function handleVerifyInstalled(
  input: VerifyInstalledInput
): Promise<ResultEnvelope<VerifyInstalledData>> {
  const pkgName = input.package ? input.package.trim() : '';
  const rootDir = path.resolve(input.projectRoot || process.cwd());
  const symbol = input.symbol ? input.symbol.trim() : undefined;
  const importPath = (input.importPath || input.subpath || '.').trim() || '.';

  // 1. Secret & Privacy Shield Check
  if (
    isBlacklistedSecretFile(pkgName) ||
    isBlacklistedSecretFile(rootDir) ||
    isBlacklistedSecretFile(importPath)
  ) {
    return createInvalidInput(
      'verify_installed',
      'Target path references a blacklisted credential or secret file (.env, key, pem)'
    ) as unknown as ResultEnvelope<VerifyInstalledData>;
  }

  // Prevent path traversal outside node_modules (e.g. "../../.env")
  if (
    !isValidPackageName(pkgName) ||
    importPath.includes('..') ||
    importPath.includes('\\') ||
    importPath.includes('\0')
  ) {
    return createInvalidInput(
      'verify_installed',
      `Invalid package name '${sanitize(pkgName, 100)}'. Package names must be valid npm identifiers and cannot contain path traversals or special characters.`
    ) as unknown as ResultEnvelope<VerifyInstalledData>;
  }

  const expectedNodeModules = path.join(rootDir, 'node_modules');
  const installedDir = path.resolve(expectedNodeModules, pkgName);

  // Strict containment check with separator to prevent prefix bypass (node_modules_evil)
  if (!isPathWithinRoot(installedDir, expectedNodeModules, path.sep)) {
    return createInvalidInput(
      'verify_installed',
      'Package path escapes node_modules directory boundary'
    ) as unknown as ResultEnvelope<VerifyInstalledData>;
  }

  let realRootDir = rootDir;
  try {
    if (fs.existsSync(rootDir)) {
      realRootDir = fs.realpathSync(rootDir);
    }
  } catch {
    return createInvalidInput(
      'verify_installed',
      'Failed to resolve canonical projectRoot path safely'
    ) as unknown as ResultEnvelope<VerifyInstalledData>;
  }

  const declaredRange = readDeclaredRange(rootDir, realRootDir, pkgName);
  const lockfileVersion = readLockfileVersion(rootDir, realRootDir, pkgName);

  // 2. Read node_modules/<pkg>/package.json
  const installedPkgJsonPath = path.join(installedDir, 'package.json');

  if (!fs.existsSync(installedPkgJsonPath)) {
    return createUnverifiable<VerifyInstalledData>(
      'verify_installed',
      'not_installed',
      `Package '${pkgName}' is not installed in local node_modules`,
      {
        package: pkgName,
        installedVersion: null,
        declaredRange,
        lockfileVersion,
        matchesDeclared: null,
        isInstalled: false,
        importPath,
      }
    );
  }

  // Symlink escape guard via realpath containment
  let realPkgJson = installedPkgJsonPath;
  let realInstalledDir = installedDir;
  try {
    realRootDir = fs.realpathSync(rootDir);
    realPkgJson = fs.realpathSync(installedPkgJsonPath);
    realInstalledDir = fs.realpathSync(installedDir);
    if (
      isBlacklistedSecretFile(realPkgJson) ||
      !isPathWithinRoot(realPkgJson, realRootDir, path.sep)
    ) {
      return createInvalidInput(
        'verify_installed',
        'Symlink target escapes projectRoot boundary or references a restricted file'
      ) as unknown as ResultEnvelope<VerifyInstalledData>;
    }
  } catch {
    return createInvalidInput(
      'verify_installed',
      'Failed to resolve canonical package path safely'
    ) as unknown as ResultEnvelope<VerifyInstalledData>;
  }

  let installedVersion: string | null = null;
  try {
    const raw = fs.readFileSync(realPkgJson, 'utf-8');
    const parsed = JSON.parse(raw) as { version?: string };
    installedVersion = parsed.version || null;
  } catch {
    return createUnverifiable<VerifyInstalledData>(
      'verify_installed',
      'analysis_incomplete',
      `Failed to parse local package.json for '${pkgName}' in node_modules`,
      {
        package: pkgName,
        installedVersion: null,
        declaredRange,
        lockfileVersion,
        matchesDeclared: null,
        isInstalled: false,
        importPath,
      }
    );
  }

  const matchesDeclared = checkVersionMatchesRange(installedVersion, declaredRange);
  const relPkgJsonRef = path.relative(rootDir, installedPkgJsonPath).replace(/\\/g, '/');

  // If no symbol check requested, we verify package existence in node_modules
  if (!symbol) {
    return createResult<VerifyInstalledData>({
      tool: 'verify_installed',
      verdict: 'verified',
      confidence: 'high',
      data: {
        package: pkgName,
        installedVersion,
        declaredRange,
        lockfileVersion,
        matchesDeclared,
        isInstalled: true,
        importPath,
      },
      evidence: [
        {
          type: 'project-file',
          ref: relPkgJsonRef,
          detail: `Found '${pkgName}@${installedVersion}' locally in node_modules`,
        },
      ],
      warnings:
        matchesDeclared === false
          ? [
              `Installed version '${installedVersion}' does not appear to satisfy declared range '${declaredRange}'.`,
            ]
          : [],
    });
  }

  // 3. Symbol verification against local node_modules (including local @types fallback)
  let declarationFile = resolveDeclarationEntry(realInstalledDir, importPath);

  if (!declarationFile && !pkgName.startsWith('@types/')) {
    const dtName = pkgName.startsWith('@')
      ? `@types/${pkgName.slice(1).replace('/', '__')}`
      : `@types/${pkgName}`;
    const dtDir = path.resolve(expectedNodeModules, dtName);
    if (isPathWithinRoot(dtDir, expectedNodeModules, path.sep) && fs.existsSync(dtDir)) {
      try {
        const realDtDir = fs.realpathSync(dtDir);
        if (isPathWithinRoot(realDtDir, realRootDir, path.sep)) {
          declarationFile = resolveDeclarationEntry(realDtDir, importPath);
        }
      } catch {
        // Ignore unsafe or unreadable @types symlink
      }
    }
  }

  if (!declarationFile) {
    return createUnverifiable<VerifyInstalledData>(
      'verify_installed',
      'no_types',
      `Locally installed '${pkgName}@${installedVersion}' does not provide declaration files (.d.ts).`,
      {
        package: pkgName,
        installedVersion,
        declaredRange,
        lockfileVersion,
        matchesDeclared,
        isInstalled: true,
        importPath,
        symbolChecked: symbol,
        symbolFound: false,
      }
    );
  }

  // Final symlink check on resolved declaration file
  try {
    const realDecl = fs.realpathSync(declarationFile);
    if (isBlacklistedSecretFile(realDecl) || !isPathWithinRoot(realDecl, realRootDir, path.sep)) {
      return createInvalidInput(
        'verify_installed',
        'Resolved declaration file escapes projectRoot boundary'
      ) as unknown as ResultEnvelope<VerifyInstalledData>;
    }
  } catch {
    return createInvalidInput(
      'verify_installed',
      'Unable to resolve declaration file safely'
    ) as unknown as ResultEnvelope<VerifyInstalledData>;
  }

  const analysis = analyzeExportedSymbols(declarationFile);
  const matched = analysis.symbols.get(symbol);
  const symbolFound = !!matched;
  const verdict = symbolFound ? 'verified' : 'not_found';
  const relDeclRef = redactLocalPaths(path.relative(rootDir, declarationFile).replace(/\\/g, '/'));

  return createResult<VerifyInstalledData>({
    tool: 'verify_installed',
    verdict,
    confidence: 'high',
    data: {
      package: pkgName,
      installedVersion,
      declaredRange,
      lockfileVersion,
      matchesDeclared,
      isInstalled: true,
      importPath,
      symbolChecked: symbol,
      symbolFound,
      symbolKind: matched?.kind || 'unknown',
      symbolSignature: matched?.signature || null,
      declarationFile: relDeclRef,
      allExportsCount: analysis.allExports.length,
    },
    evidence: [
      {
        type: 'declaration',
        ref: relDeclRef,
        detail: symbolFound
          ? `Symbol '${symbol}' verified in local node_modules (${relDeclRef})`
          : `Symbol '${symbol}' not found in local node_modules declarations (${relDeclRef})`,
      },
    ],
    warnings: [],
  });
}
