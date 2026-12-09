/**
 * Denvora Groundwork MCP Server.
 * Implements Model Context Protocol over stdio transport.
 * Public contract: groundwork/1 (v0.2.1).
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ToolAnnotations } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { createResult } from './core/result.js';

// Verify Module Handlers
import { handleVerifyPackage } from './tools/verify-package.js';
import { handleVerifySymbol } from './tools/verify-symbol.js';
import { handleSuggestSymbol } from './tools/suggest-symbol.js';
import { handleScanVulnerabilities } from './tools/scan-vulnerabilities.js';
import { handleVerifyInstalled } from './tools/verify-installed.js';
import { handleVerifyProject } from './tools/verify-project.js';

// Plan Module Handlers
import { handlePlanBrainstorm } from './tools/plan-brainstorm.js';
import { handlePlanTemplate } from './tools/plan-template.js';
import { handlePlanCheck } from './tools/plan-check.js';
import { handlePlanNextSlice } from './tools/plan-next-slice.js';
import { handlePlanMode } from './tools/plan-mode.js';

const READ_ONLY_LOCAL_ANNOTATIONS: ToolAnnotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

const READ_ONLY_NETWORK_ANNOTATIONS: ToolAnnotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
};

function toTextResult(payload: unknown) {
  return {
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(payload, null, 2),
      },
    ],
  };
}

export function createGroundworkServer(): McpServer {
  const server = new McpServer(
    {
      name: 'denvora-groundwork',
      version: '0.2.1',
    },
    {
      instructions:
        'Denvora Groundwork provides deterministic npm/TypeScript verification, read-only project dependency auditing, and spec-driven planning aligned with denvora-ai-skills. Zero LLM calls, zero API keys, and strict Secret & Privacy Shield protection.',
    }
  );

  // -------------------------------------------------------------
  // Tool 0: groundwork_status
  // -------------------------------------------------------------
  server.registerTool(
    'groundwork_status',
    {
      title: 'Groundwork Server Status',
      description:
        'Check Denvora Groundwork MCP server health, schema version, registered tool inventory, and active Secret Shield boundaries. Use this as a quick diagnostics check; do not call it to verify npm packages or project dependencies (use verify_package or verify_project instead). Offline, read-only, deterministic, no network calls or side effects.',
      annotations: READ_ONLY_LOCAL_ANNOTATIONS,
    },
    async () => {
      const result = createResult({
        tool: 'groundwork_status',
        verdict: 'verified',
        confidence: 'high',
        data: {
          server: 'denvora-groundwork',
          version: '0.2.1',
          schema: 'groundwork/1',
          transport: 'stdio (JSON-RPC 2.0)',
          toolCount: 12,
          capabilities: {
            verifyModule: 'npm/TypeScript AST analysis, OSV CVE audit & project dependency health',
            planModule: 'Spec-Driven Development templates (9 docs), quality gate & denvora-ai-skills mode router',
            secretShield: 'active (file blacklist, symlink containment, tarball sandbox, auto-redaction)',
          },
          invariants: [
            'Zero external LLM calls',
            'Zero API keys required',
            'Static AST analysis only — no package code execution',
            'Honest three-state verdicts (verified, not_found, unverifiable)',
          ],
        },
        evidence: [
          {
            type: 'project-file',
            ref: 'package.json',
            detail: 'Local stdio execution in strict TypeScript runtime (v0.2.1)',
          },
        ],
      });

      return toTextResult(result);
    }
  );

  // -------------------------------------------------------------
  // Tool 1: verify_package
  // -------------------------------------------------------------
  server.registerTool(
    'verify_package',
    {
      title: 'Verify npm Package',
      description:
        'Verify whether an npm package and optional version exist on the remote npm registry, check deprecation notices, detect typosquatting lookalikes, and inspect TypeScript declaration availability. Use before installing or recommending a package; use verify_installed for local node_modules or verify_symbol to check specific exported APIs. Read-only HTTPS GET to registry.npmjs.org; never executes package code; returns a groundwork/1 verdict.',
      inputSchema: {
        name: z
          .string()
          .min(1)
          .describe('Exact npm package name to verify (e.g. "zod", "@types/node"). Path traversals and secret filenames are rejected.'),
        version: z
          .string()
          .optional()
          .describe('Optional exact semver or dist-tag to verify (e.g. "3.24.1", "latest"). Defaults to "latest".'),
        ecosystem: z
          .literal('npm')
          .optional()
          .default('npm')
          .describe('Target package ecosystem. Currently only "npm" is supported; defaults to "npm".'),
      },
      annotations: READ_ONLY_NETWORK_ANNOTATIONS,
    },
    async ({ name, version, ecosystem }) => toTextResult(await handleVerifyPackage({ name, version, ecosystem }))
  );

  // -------------------------------------------------------------
  // Tool 2: verify_symbol
  // -------------------------------------------------------------
  server.registerTool(
    'verify_symbol',
    {
      title: 'Verify Exported Symbol',
      description:
        'Verify whether a specific named or default export exists in an npm package using static TypeScript Compiler AST analysis on .d.ts declarations (with @types/* fallback). Use when you know the expected symbol name; if it returns not_found or you are unsure of the spelling, call suggest_symbol instead, or use verify_installed for offline local node_modules. Read-only HTTPS download from registry.npmjs.org into an isolated temp sandbox; never executes code.',
      inputSchema: {
        package: z
          .string()
          .min(1)
          .describe('Exact npm package name containing or paired with @types declarations (e.g. "zod", "express").'),
        symbol: z
          .string()
          .min(1)
          .describe('Exact exported symbol identifier to verify (e.g. "z", "Router", "default").'),
        version: z
          .string()
          .optional()
          .describe('Optional semver version or dist-tag (e.g. "3.24.1", "latest"). Defaults to "latest".'),
        importPath: z
          .string()
          .optional()
          .describe('Optional package subpath export to inspect (e.g. "./client", "./server/mcp"). Defaults to "." (root).'),
        subpath: z
          .string()
          .optional()
          .describe('Optional alias for importPath (e.g. "./client"). Ignored if importPath is provided.'),
        kind: z
          .enum(['any', 'function', 'class', 'type', 'interface', 'const', 'variable', 'enum', 'namespace'])
          .optional()
          .describe('Optional TypeScript declaration kind constraint (e.g. "function", "interface"). Defaults to "any".'),
      },
      annotations: READ_ONLY_NETWORK_ANNOTATIONS,
    },
    async (args) => toTextResult(await handleVerifySymbol(args))
  );

  // -------------------------------------------------------------
  // Tool 3: suggest_symbol
  // -------------------------------------------------------------
  server.registerTool(
    'suggest_symbol',
    {
      title: 'Suggest Closest Export Symbols',
      description:
        'Find the closest real exported symbol names in an npm package using Levenshtein distance and substring ranking, returning each match with its AST kind and signature. Use after verify_symbol returns not_found or when searching for exact export names; do not use for exact boolean verification (use verify_symbol). Read-only static .d.ts AST inspection over registry.npmjs.org; never executes code.',
      inputSchema: {
        package: z
          .string()
          .min(1)
          .describe('Exact npm package name to inspect (e.g. "zod", "date-fns").'),
        symbol: z
          .string()
          .min(1)
          .describe('Suspected, misspelled, or partial symbol name to match against real exports (e.g. "formatDate", "Z").'),
        version: z
          .string()
          .optional()
          .describe('Optional semver version or dist-tag (e.g. "latest"). Defaults to "latest".'),
        importPath: z
          .string()
          .optional()
          .describe('Optional package subpath export to search (e.g. "./locale"). Defaults to "." (root).'),
        subpath: z
          .string()
          .optional()
          .describe('Optional alias for importPath. Ignored if importPath is provided.'),
        limit: z
          .number()
          .int()
          .min(1)
          .max(20)
          .optional()
          .default(5)
          .describe('Maximum number of ranked symbol suggestions to return (1–20). Defaults to 5.'),
      },
      annotations: READ_ONLY_NETWORK_ANNOTATIONS,
    },
    async (args) => toTextResult(await handleSuggestSymbol(args))
  );

  // -------------------------------------------------------------
  // Tool 4: scan_vulnerabilities
  // -------------------------------------------------------------
  server.registerTool(
    'scan_vulnerabilities',
    {
      title: 'Scan Package Vulnerabilities',
      description:
        'Scan a single npm package version against the OSV advisory database (api.osv.dev) to list known CVEs, GHSA advisories, severity ratings, and fixed versions. Use for deep CVE inspection of one package; use verify_project to audit all dependencies in a local package.json at once. Read-only HTTPS queries to registry.npmjs.org (when resolving latest) and api.osv.dev.',
      inputSchema: {
        package: z
          .string()
          .min(1)
          .describe('Exact npm package name to scan (e.g. "lodash", "express").'),
        version: z
          .string()
          .optional()
          .describe('Optional exact semver version to query (e.g. "4.17.4"). Defaults to resolving "latest" from npm.'),
        ecosystem: z
          .literal('npm')
          .optional()
          .default('npm')
          .describe('Target package ecosystem. Currently only "npm" is supported; defaults to "npm".'),
      },
      annotations: READ_ONLY_NETWORK_ANNOTATIONS,
    },
    async (args) => toTextResult(await handleScanVulnerabilities(args))
  );

  // -------------------------------------------------------------
  // Tool 5: verify_installed
  // -------------------------------------------------------------
  server.registerTool(
    'verify_installed',
    {
      title: 'Verify Locally Installed Package',
      description:
        'Inspect a package actually installed in local node_modules, comparing its installed version against package.json declaredRange and package-lock.json lockfileVersion, and optionally verifying an exported symbol in local .d.ts files. Use for offline local workspace checks; use verify_package for remote npm lookups or verify_project for whole-project audits. 100% offline, read-only, enforces symlink containment and Secret Shield file blacklists.',
      inputSchema: {
        projectRoot: z
          .string()
          .optional()
          .describe('Absolute path to the local project root containing package.json and node_modules. Defaults to current working directory.'),
        package: z
          .string()
          .min(1)
          .describe('Exact installed npm package name to inspect (e.g. "zod", "@types/node"). Secret filenames are blocked.'),
        symbol: z
          .string()
          .optional()
          .describe('Optional export symbol name to verify in local .d.ts declarations (e.g. "z"). Omit to check installation and version only.'),
        importPath: z
          .string()
          .optional()
          .describe('Optional subpath within the package when verifying a symbol (e.g. "./client"). Defaults to ".".'),
        subpath: z
          .string()
          .optional()
          .describe('Optional alias for importPath. Ignored if importPath is provided.'),
      },
      annotations: READ_ONLY_LOCAL_ANNOTATIONS,
    },
    async (args) => toTextResult(await handleVerifyInstalled(args))
  );

  // -------------------------------------------------------------
  // Tool 6: verify_project
  // -------------------------------------------------------------
  server.registerTool(
    'verify_project',
    {
      title: 'Audit Project Dependencies',
      description:
        'Run a read-only batch audit across dependencies declared in local package.json, checking node_modules presence, typosquatting alerts, and optional batch OSV CVE advisories. Use for project-wide health or pre-release reviews; use verify_installed for single-package symbol AST checks or scan_vulnerabilities for full advisory details. Offline unless checkVulnerabilities is true (queries api.osv.dev/v1/querybatch).',
      inputSchema: {
        projectRoot: z
          .string()
          .optional()
          .describe('Absolute path to the local project root containing package.json. Defaults to current working directory.'),
        includeDev: z
          .boolean()
          .optional()
          .default(true)
          .describe('Whether to include devDependencies alongside dependencies. Defaults to true.'),
        checkVulnerabilities: z
          .boolean()
          .optional()
          .default(false)
          .describe('When true, queries api.osv.dev/v1/querybatch for installed package versions; when false, runs 100% offline. Defaults to false.'),
        maxPackages: z
          .number()
          .int()
          .min(1)
          .max(30)
          .optional()
          .default(20)
          .describe('Maximum number of declared dependencies to audit in one call (1–30). Defaults to 20.'),
      },
      annotations: READ_ONLY_NETWORK_ANNOTATIONS,
    },
    async (args) => toTextResult(await handleVerifyProject(args))
  );

  // -------------------------------------------------------------
  // Tool 7: plan_brainstorm
  // -------------------------------------------------------------
  server.registerTool(
    'plan_brainstorm',
    {
      title: 'Brainstorm Clarifying Questions',
      description:
        'Generate at most 3 targeted clarifying questions (skipping already-known answers) and scope-trimming frameworks (MoSCoW, Smallest Lovable v1) to turn a rough idea into a concrete spec. Use early before writing a PRD; use plan_template once requirements are clear to generate document skeletons. 100% offline, read-only, deterministic, bilingual (en/id).',
      inputSchema: {
        idea: z
          .string()
          .optional()
          .describe('Short description of the product idea or feature request (e.g. "CLI expense tracker"). Provide idea or context.'),
        context: z
          .string()
          .optional()
          .describe('Optional additional background or alias for idea when idea is omitted.'),
        stage: z
          .enum(['explore', 'shape', 'scope', 'validate', 'idea', 'tech', 'tasks'])
          .optional()
          .default('explore')
          .describe('Current planning stage guiding question focus. Defaults to "explore".'),
        known: z
          .record(z.string(), z.any())
          .optional()
          .describe('Key-value map of facts already answered by the user (e.g. { "targetUser": "freelancers" }) to avoid duplicate questions.'),
        language: z
          .enum(['en', 'id'])
          .optional()
          .default('en')
          .describe('Output language for questions and frameworks ("en" for English, "id" for Indonesian). Defaults to "en".'),
      },
      annotations: READ_ONLY_LOCAL_ANNOTATIONS,
    },
    async (args) => toTextResult(await handlePlanBrainstorm(args))
  );

  // -------------------------------------------------------------
  // Tool 8: plan_template
  // -------------------------------------------------------------
  server.registerTool(
    'plan_template',
    {
      title: 'Generate SDD Document Template',
      description:
        'Generate structured section metadata, writing hints, and a ready-to-fill Markdown skeleton for 9 Spec-Driven Development document types (brief, prd, workflow, tasks, decisions, architecture, test-plan, launch-checklist, brainstorm-canvas). Use when drafting a new spec; use plan_check to validate an existing draft. 100% offline, read-only, deterministic, bilingual (en/id).',
      inputSchema: {
        doc: z
          .string()
          .optional()
          .describe('Document type: "brief" | "prd" | "workflow" | "tasks" | "decisions" | "architecture" | "test-plan" | "launch-checklist" | "brainstorm-canvas". Defaults to "prd".'),
        type: z
          .string()
          .optional()
          .describe('Optional alias for doc when doc is omitted.'),
        level: z
          .enum(['lite', 'full'])
          .optional()
          .default('lite')
          .describe('Template depth: "lite" for small MVPs/slices or "full" for comprehensive specs. Defaults to "lite".'),
        language: z
          .enum(['en', 'id'])
          .optional()
          .default('en')
          .describe('Output language ("en" for English, "id" for Indonesian). Defaults to "en".'),
        projectName: z
          .string()
          .optional()
          .describe('Optional project or feature title inserted into the generated Markdown header.'),
      },
      annotations: READ_ONLY_LOCAL_ANNOTATIONS,
    },
    async (args) => toTextResult(await handlePlanTemplate(args))
  );

  // -------------------------------------------------------------
  // Tool 9: plan_check
  // -------------------------------------------------------------
  server.registerTool(
    'plan_check',
    {
      title: 'Validate Plan Quality & Secret Leaks',
      description:
        'Audit a Markdown PRD, workflow, or task list for missing required sections, vague unmeasured wording (e.g. "fast", "easy"), missing non-goals, missing checkboxes, and accidentally pasted API keys or credentials. Use before writing implementation code; use plan_template to create a skeleton or plan_next_slice to pick the next task. 100% offline, read-only, deterministic, redacts detected secrets.',
      inputSchema: {
        doc: z
          .string()
          .optional()
          .describe('Document type being audited (e.g. "prd", "workflow", "tasks", "brief", "architecture"). Defaults to "prd".'),
        type: z
          .string()
          .optional()
          .describe('Optional alias for doc when doc is omitted.'),
        text: z
          .string()
          .optional()
          .describe('Full Markdown content of the plan document to inspect. Provide text or content.'),
        content: z
          .string()
          .optional()
          .describe('Optional alias for text when text is omitted.'),
        context: z
          .record(z.string(), z.any())
          .optional()
          .describe('Optional cross-check context object (e.g. { "tasksText": "..." }) to detect PRD scope missing from tasks.'),
        language: z
          .enum(['en', 'id'])
          .optional()
          .default('en')
          .describe('Output language for issue explanations and fixes ("en" or "id"). Defaults to "en".'),
      },
      annotations: READ_ONLY_LOCAL_ANNOTATIONS,
    },
    async (args) => toTextResult(await handlePlanCheck(args))
  );

  // -------------------------------------------------------------
  // Tool 10: plan_next_slice
  // -------------------------------------------------------------
  server.registerTool(
    'plan_next_slice',
    {
      title: 'Select Next Unblocked Task Slice',
      description:
        'Parse a Markdown checklist containing task IDs, dependencies ([after: T1]), and verification commands ([verify: npm test]), detect dependency cycles or deadlocks, and return the next unblocked task slice. Use during implementation after tasks are defined; use plan_check to validate plan quality first. 100% offline, read-only, deterministic.',
      inputSchema: {
        tasksText: z
          .string()
          .min(1)
          .describe('Markdown task list with checkboxes (- [ ] / - [x]), optional [after: ID] dependencies, and [verify: command] tags.'),
        focus: z
          .string()
          .optional()
          .describe('Optional keyword or module filter (e.g. "core", "auth") to prioritize matching unblocked tasks.'),
      },
      annotations: READ_ONLY_LOCAL_ANNOTATIONS,
    },
    async (args) => toTextResult(await handlePlanNextSlice(args))
  );

  // -------------------------------------------------------------
  // Tool 11: plan_mode
  // -------------------------------------------------------------
  server.registerTool(
    'plan_mode',
    {
      title: 'Classify Request & Route Workflow Mode',
      description:
        'Classify a user request into one of 7 deterministic workflow modes (advisor, brainstorm, plan, workflow, build, debug, review) and return the recommended Groundwork tool sequence, Decision Card template, and Secret Shield guardrails. Call this first when starting an open-ended request to pick the right workflow; do not call it to validate a Markdown file (use plan_check) or inspect packages (use verify_package). 100% offline, read-only, deterministic, redacts secrets in request input.',
      inputSchema: {
        request: z
          .string()
          .min(1)
          .describe('Raw user prompt or task description to classify (e.g. "Build a PRD for an invoicing CLI" or "Fix import error in zod"). Secrets are auto-redacted.'),
        hasProject: z
          .boolean()
          .optional()
          .default(false)
          .describe('Set true if an existing codebase/project is already present in the workspace (routes ambiguous build requests to "build" instead of "plan"). Defaults to false.'),
        language: z
          .enum(['en', 'id'])
          .optional()
          .default('en')
          .describe('Output language for mode banners, guardrails, and Decision Card template ("en" or "id"). Defaults to "en".'),
      },
      annotations: READ_ONLY_LOCAL_ANNOTATIONS,
    },
    async (args) => toTextResult(await handlePlanMode(args))
  );

  return server;
}
