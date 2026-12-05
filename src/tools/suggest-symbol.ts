/**
 * suggest_symbol tool handler.
 * Ranks closest real export names for mistyped or hallucinated symbols, preserving kind and signature.
 */

import { loadPackageDeclarations } from './verify-symbol.js';
import { levenshteinDistance } from '../verify/typosquat.js';
import { createResult, createUnverifiable, ResultEnvelope } from '../core/result.js';
import { SymbolKind } from '../verify/symbols.js';

export interface SuggestSymbolInput {
  package: string;
  symbol?: string;
  query?: string;
  version?: string;
  importPath?: string;
  subpath?: string;
  limit?: number;
}

export interface SymbolSuggestion {
  name: string;
  kind: SymbolKind;
  signature: string | null;
  distance: number;
  matchReason: 'case' | 'substring' | 'typo';
}

export interface SuggestSymbolData {
  package: string;
  query: string;
  version: string;
  importPath: string;
  suggestions: SymbolSuggestion[];
  totalAvailableExports: number;
}

export async function handleSuggestSymbol(
  input: SuggestSymbolInput
): Promise<ResultEnvelope<SuggestSymbolData>> {
  const pkgName = input.package ? input.package.trim() : '';
  const query = (input.symbol || input.query || '').trim();
  const importPath = (input.importPath || input.subpath || '.').trim() || '.';
  const limit = Math.min(Math.max(input.limit || 5, 1), 20);

  if (!pkgName || !query) {
    return createUnverifiable(
      'suggest_symbol',
      'invalid_input',
      'Both package and symbol/query string are required',
      {
        package: pkgName,
        query,
        version: input.version || 'latest',
        importPath,
        suggestions: [],
        totalAvailableExports: 0,
      }
    );
  }

  const loaded = await loadPackageDeclarations(
    {
      package: pkgName,
      symbol: query,
      version: input.version,
      importPath,
    },
    'suggest_symbol'
  );

  if (!loaded.ok) {
    if (loaded.envelope.verdict === 'not_found') {
      return createResult<SuggestSymbolData>({
        tool: 'suggest_symbol',
        verdict: 'not_found',
        confidence: 'high',
        data: {
          package: pkgName,
          query,
          version: loaded.envelope.data.resolvedVersion || input.version || 'latest',
          importPath,
          suggestions: [],
          totalAvailableExports: 0,
        },
        evidence: loaded.envelope.evidence,
        warnings: loaded.envelope.warnings,
      });
    }

    return createUnverifiable<SuggestSymbolData>(
      'suggest_symbol',
      loaded.envelope.reason || 'analysis_incomplete',
      loaded.envelope.warnings.join('; ') || 'Could not analyze package exports',
      {
        package: pkgName,
        query,
        version: loaded.envelope.data.resolvedVersion || input.version || 'latest',
        importPath,
        suggestions: [],
        totalAvailableExports: 0,
      }
    );
  }

  const { analysis, resolvedVersion, relativeDeclarationRef } = loaded;
  const allExports = analysis.allExports;

  if (!allExports || allExports.length === 0) {
    return createResult<SuggestSymbolData>({
      tool: 'suggest_symbol',
      verdict: 'not_found',
      confidence: 'medium',
      data: {
        package: pkgName,
        query,
        version: resolvedVersion,
        importPath,
        suggestions: [],
        totalAvailableExports: 0,
      },
      evidence: [
        {
          type: 'declaration',
          ref: relativeDeclarationRef,
          detail: `No exports found in declaration entry for '${pkgName}@${resolvedVersion}'`,
        },
      ],
      warnings: [`No exports found in package '${pkgName}'.`],
    });
  }

  const queryLower = query.toLowerCase();

  // Score each export while preserving real AST kind and signature
  const scored: SymbolSuggestion[] = allExports.map((name) => {
    const nameLower = name.toLowerCase();
    const symMeta = analysis.symbols.get(name);
    let dist = levenshteinDistance(queryLower, nameLower);
    let matchReason: 'case' | 'substring' | 'typo' = 'typo';

    if (queryLower === nameLower) {
      dist = 0.1;
      matchReason = 'case';
    } else if (nameLower.includes(queryLower) || queryLower.includes(nameLower)) {
      dist = Math.max(0.5, dist * 0.5);
      matchReason = 'substring';
    }

    return {
      name,
      kind: symMeta?.kind || 'unknown',
      signature: symMeta?.signature || null,
      distance: Math.round(dist * 10) / 10,
      matchReason,
    };
  });

  scored.sort((a, b) => a.distance - b.distance);
  const topSuggestions = scored.slice(0, limit);

  return createResult<SuggestSymbolData>({
    tool: 'suggest_symbol',
    verdict: topSuggestions.length > 0 ? 'verified' : 'not_found',
    confidence: 'high',
    data: {
      package: pkgName,
      query,
      version: resolvedVersion,
      importPath,
      suggestions: topSuggestions,
      totalAvailableExports: allExports.length,
    },
    evidence: [
      {
        type: 'declaration',
        ref: relativeDeclarationRef,
        detail: `Found ${topSuggestions.length} closest real symbols matching '${query}' from ${allExports.length} exports`,
      },
    ],
    warnings: [],
  });
}
