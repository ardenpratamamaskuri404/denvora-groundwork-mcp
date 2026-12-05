name: Feature Request
description: Propose an improvement to Verify, Plan, or denvora-ai-skills integration
title: "[Feature]: "
labels: ["enhancement"]
body:
  - type: textarea
    id: problem
    attributes:
      label: Problem Statement
      description: What problem does this solve? Does it keep zero LLM calls and deterministic behavior?
    validations:
      required: true
  - type: textarea
    id: proposal
    attributes:
      label: Proposed Solution
    validations:
      required: true
