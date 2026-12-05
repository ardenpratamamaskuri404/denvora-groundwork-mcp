/**
 * plan_mode tool handler.
 * Deterministic Mode Router & Decision Card scaffold synchronized with denvora-ai-skills.
 * Helps AI assistants collaborate seamlessly between denvora-ai-skills (behavior) and Groundwork MCP (facts).
 */

import { createResult, ResultEnvelope } from '../core/result.js';
import { redactSecrets, sanitize } from '../core/sanitize.js';

export type SkillMode =
  | 'advisor'
  | 'brainstorm'
  | 'plan'
  | 'workflow'
  | 'build'
  | 'debug'
  | 'review';

export interface PlanModeInput {
  request: string;
  hasProject?: boolean;
  language?: 'en' | 'id';
}

export interface PlanModeData {
  mode: SkillMode;
  modeBanner: string;
  confidence: 'high' | 'medium';
  rationale: string;
  workflowFlow: string[];
  recommendedTools: Array<{
    tool: string;
    when: string;
    purpose: string;
  }>;
  decisionCardTemplate: string;
  skillGuardrails: string[];
  fallbackIfMcpUnavailable: string;
  nextStep: string;
}

function detectMode(text: string, hasProject?: boolean): { mode: SkillMode; confidence: 'high' | 'medium'; rationale: string } {
  const lower = text.toLowerCase();

  if (/\b(error|bug|crash|exception|stack\s*trace|gagal|rusak|fix|debug|kenapa|merah)\b/i.test(lower)) {
    return {
      mode: 'debug',
      confidence: 'high',
      rationale: 'Request indicates troubleshooting an error, failure, or unexpected behavior.',
    };
  }

  if (/\b(review|audit|cek|check|siap\s*rilis|launch|security|cve|vulnerability|rentan|aman)\b/i.test(lower)) {
    return {
      mode: 'review',
      confidence: 'high',
      rationale: 'Request asks for verification, security review, or pre-release auditing.',
    };
  }

  if (/\b(kasih\s*saran|saran\s*ide|ide\s*apa|bingung|suggest\s*ideas?|recommend\s*app|what\s*should\s*i\s*build)\b/i.test(lower)) {
    return {
      mode: 'advisor',
      confidence: 'high',
      rationale: 'User is exploring ideas and needs beginner-friendly Decision Card options.',
    };
  }

  if (/\b(brainstorm|bantu\s*pikirin|rapikan\s*ide|clarify|scope|canvas|brief)\b/i.test(lower)) {
    return {
      mode: 'brainstorm',
      confidence: 'high',
      rationale: 'User has an early idea that needs clarifying questions and scope trimming.',
    };
  }

  if (/\b(alur\s*kerja|workflow|tasks?|roadmap|langkah|step[- ]?by[- ]?step|checklist)\b/i.test(lower)) {
    return {
      mode: 'workflow',
      confidence: 'high',
      rationale: 'User wants execution phases, workflows, or task slices.',
    };
  }

  if (/\b(prd|rencana|plan|spec|blueprint|architecture|desain\s*sistem)\b/i.test(lower)) {
    return {
      mode: 'plan',
      confidence: 'high',
      rationale: 'User wants a structured PRD Blueprint or technical architecture specification.',
    };
  }

  if (/\b(mulai\s*bikin|build|implement|kode|coding|lanjut|next\s*slice|kerjakan|buatkan\s*fitur)\b/i.test(lower)) {
    return {
      mode: hasProject ? 'build' : 'plan',
      confidence: 'medium',
      rationale: hasProject
        ? 'Existing project detected; move cleanly through verifiable task slices.'
        : 'Implementation requested without an existing project plan; start with a concise spec or slice plan.',
    };
  }

  return {
    mode: hasProject ? 'build' : 'brainstorm',
    confidence: 'medium',
    rationale: hasProject
      ? 'Defaulting to verified slice execution for an active project.'
      : 'Defaulting to idea clarification before scaffolding code.',
  };
}

export async function handlePlanMode(
  input: PlanModeInput
): Promise<ResultEnvelope<PlanModeData>> {
  const rawReq = input.request ? redactSecrets(input.request.trim()) : '';
  const language = input.language === 'id' ? 'id' : 'en';
  const isId = language === 'id';

  const { mode, confidence, rationale } = detectMode(rawReq, input.hasProject);

  const labels: Record<SkillMode, { id: string; en: string }> = {
    advisor: { id: 'Mode: Saran Ide (Advisor)', en: 'Mode: Idea Advisor' },
    brainstorm: { id: 'Mode: Brainstorm & Klarifikasi', en: 'Mode: Brainstorm & Clarify' },
    plan: { id: 'Mode: Perencanaan PRD (SDD)', en: 'Mode: Plan (SDD Blueprint)' },
    workflow: { id: 'Mode: Alur Kerja & Tugas', en: 'Mode: Workflow & Tasks' },
    build: { id: 'Mode: Eksekusi Bertahap (Slice)', en: 'Mode: Build (Verified Slices)' },
    debug: { id: 'Mode: Investigasi Error (Debug)', en: 'Mode: Debug Protocol' },
    review: { id: 'Mode: Review & Audit Keamanan', en: 'Mode: Review & Security Audit' },
  };

  const toolsByMode: Record<SkillMode, Array<{ tool: string; when: string; purpose: string }>> = {
    advisor: [
      {
        tool: 'plan_brainstorm',
        when: 'Before proposing options',
        purpose: 'Generate <=3 clarifying questions & scope frameworks.',
      },
      {
        tool: 'verify_package',
        when: 'When recommending stacks/libraries',
        purpose: 'Prove packages exist, check deprecation & typosquats.',
      },
    ],
    brainstorm: [
      {
        tool: 'plan_brainstorm',
        when: 'Immediately',
        purpose: 'Select frameworks (MoSCoW, Smallest Lovable v1) and max 3 blocking questions.',
      },
      {
        tool: 'plan_template',
        when: 'After answers received',
        purpose: 'Generate BRIEF or brainstorm-canvas skeleton.',
      },
    ],
    plan: [
      {
        tool: 'plan_template',
        when: 'To scaffold spec',
        purpose: 'Generate SDD PRD / Architecture / Test-Plan skeleton.',
      },
      {
        tool: 'verify_package',
        when: 'Before locking dependencies in PRD',
        purpose: 'Confirm every package exists and inspect TS type availability.',
      },
      {
        tool: 'plan_check',
        when: 'Before coding',
        purpose: 'Gate check for missing sections, vague wording, non-goals, and leaked secrets.',
      },
    ],
    workflow: [
      {
        tool: 'plan_template',
        when: 'To generate WORKFLOW or TASKS',
        purpose: 'Produce phase roadmap and dependency-aware checklist tasks.',
      },
      {
        tool: 'plan_check',
        when: 'To validate TASKS vs PRD',
        purpose: 'Ensure alignment and verify step completeness.',
      },
      {
        tool: 'plan_next_slice',
        when: 'To pick the first actionable slice',
        purpose: 'Return unblocked task with explicit verify command.',
      },
    ],
    build: [
      {
        tool: 'plan_next_slice',
        when: 'Start of each slice',
        purpose: 'Select one atomic task without dependency deadlock.',
      },
      {
        tool: 'verify_installed',
        when: 'Before importing local deps',
        purpose: 'Verify installed versions & .d.ts exports locally.',
      },
      {
        tool: 'verify_symbol',
        when: 'Before using external APIs',
        purpose: 'Static AST check that exported symbol and kind exist.',
      },
    ],
    debug: [
      {
        tool: 'verify_symbol',
        when: 'When error mentions missing export/import',
        purpose: 'Prove whether the function/class exists in that version.',
      },
      {
        tool: 'suggest_symbol',
        when: 'When symbol is not_found',
        purpose: 'Get closest real symbol names with signatures.',
      },
      {
        tool: 'verify_installed',
        when: 'When local version mismatch is suspected',
        purpose: 'Inspect actual node_modules version vs package.json range.',
      },
    ],
    review: [
      {
        tool: 'verify_project',
        when: 'On project release review',
        purpose: 'Batch-check dependencies, typosquat flags, and OSV vulnerabilities.',
      },
      {
        tool: 'scan_vulnerabilities',
        when: 'For deep CVE details on a specific dependency',
        purpose: 'Query api.osv.dev advisories and fixed versions.',
      },
      {
        tool: 'plan_check',
        when: 'On launch-checklist or PRD',
        purpose: 'Confirm zero secret leaks and acceptance readiness.',
      },
    ],
  };

  const decisionCardTemplate = isId
    ? `Pilihan A: <Nama Opsi>
Singkatnya: <1 kalimat bahasa sederhana>
Analogi: <perbandingan sehari-hari>
Cocok kalau: <situasi pengguna>
Kelebihan / Kekurangan: <1-2 poin>

Rekomendasi saya: <A/B/C> karena <alasan terkait tujuan>.
Kalau ragu, pilih: <default aman>.`
    : `Option A: <Name>
In short: <1 plain sentence>
Analogy: <everyday comparison>
Best if: <situation>
Pros / Cons: <1-2 points>

Recommendation: <A/B/C> because <reason tied to user goals>.
Safe default: <option>.`;

  const skillGuardrails = isId
    ? [
        'Read Before Write: selalu baca file proyek sebelum mengedit.',
        'Scoped Edits Only: ubah hanya file yang relevan dengan tugas aktif.',
        'Secret & Privacy Shield: dilarang menyentuh .env, kredensial, atau key; sensor [REDACTED_SECRET].',
        'Honest Reporting: laporkan selesai, belum diuji, atau asumsi secara jujur.',
      ]
    : [
        'Read Before Write: inspect existing config and code before editing.',
        'Scoped Edits Only: touch only files required for the active slice.',
        'Secret & Privacy Shield: never inspect or pass .env/credentials/keys; redact as [REDACTED_SECRET].',
        'Honest Reporting: separate verified facts from untested items and assumptions.',
      ];

  const fallbackIfMcpUnavailable = isId
    ? 'Jika Groundwork MCP sedang nonaktif, nyatakan sekali dengan jujur lalu gunakan template lite bawaan denvora-ai-skills (references/prd-blueprint.md) dan pemeriksaan node_modules manual.'
    : 'If Groundwork MCP is unavailable, state so honestly once and fall back to denvora-ai-skills built-in references (references/prd-blueprint.md) and manual inspections.';

  const nextStep = isId
    ? `Aktifkan ${labels[mode].id} lalu jalankan tool pertama: ${toolsByMode[mode][0]?.tool || 'plan_brainstorm'}.`
    : `Proceed in ${labels[mode].en} and invoke ${toolsByMode[mode][0]?.tool || 'plan_brainstorm'} first.`;

  return createResult<PlanModeData>({
    tool: 'plan_mode',
    verdict: 'verified',
    confidence,
    data: {
      mode,
      modeBanner: isId ? labels[mode].id : labels[mode].en,
      confidence,
      rationale: sanitize(rationale, 300),
      workflowFlow: ['advisor', 'brainstorm', 'plan', 'workflow', 'build', 'review'],
      recommendedTools: toolsByMode[mode],
      decisionCardTemplate,
      skillGuardrails,
      fallbackIfMcpUnavailable,
      nextStep,
    },
    evidence: [
      {
        type: 'project-file',
        ref: 'groundwork/plan-mode-router',
        detail: `Routed request (${rawReq ? `${rawReq.length} chars` : 'empty'}) to '${mode}' mode aligned with denvora-ai-skills`,
      },
    ],
    warnings:
      rawReq !== (input.request?.trim() || '')
        ? ['Potential secret pattern detected in request input and automatically redacted.']
        : [],
  });
}
