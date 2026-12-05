name: Bug Report
description: Report a bug, incorrect verdict, or installation issue in Denvora Groundwork MCP
title: "[Bug]: "
labels: ["bug"]
body:
  - type: markdown
    attributes:
      value: >
        Thank you for reporting an issue! **Never paste real `.env` secrets, API keys, or tokens.**
  - type: input
    id: version
    attributes:
      label: Groundwork Version & Environment
      description: e.g. v0.2.0, Node 22, Windows / macOS / Linux, Antigravity / Claude / Cursor
    validations:
      required: true
  - type: textarea
    id: steps
    attributes:
      label: Steps to Reproduce
      description: Exact tool call or command executed
    validations:
      required: true
  - type: textarea
    id: expected
    attributes:
      label: Expected vs Actual Behavior
    validations:
      required: true
