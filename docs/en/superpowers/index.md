---
title: Design Specs
description: Focused Apollo Map Studio engineering design notes on rendering, code review, feature requirements, acceptance cases, and architecture constraints.
---

# Design Specs

This section collects focused engineering design documents for maintainers who need to review a proposal, understand trade-offs, or continue related implementation work.

## Design specifications

| Document                                                                                                          | Purpose                                                                                      | Status  |
| ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------- |
| [Viewport Culling Design](./specs/2026-04-02-viewport-culling-design.md)                                          | RBush spatial index and MapLibre source updates for viewport-limited rendering on large maps | Current |
| [Architecture patterns and constraints (2026-12-24)](../../superpowers/specs/2026-12-24-architecture-patterns.md) | Layering, mutation pipeline, element descriptors, and IO boundaries (Chinese)                | Current |
| [Feature requirements (2026-12-24)](../../superpowers/specs/2026-12-24-feature-requirements.md)                   | Product capability list, FR identifiers, and acceptance baseline (Chinese)                   | Current |
| [Feature test cases (2026-12-24)](../../superpowers/specs/2026-12-24-feature-test-cases.md)                       | Acceptance cases organized by FR plus gap assessment (Chinese)                               | Current |
| [Code review and refactor design (2026-12-23)](../../superpowers/specs/2026-12-23-codebase-audit-and-refactor.md) | Dead-code, validation, patch, and architecture diagnosis with phased refactor plan (Chinese) | Current |

## Verification reports

| Document                                                                                          | Contents                                                                                                     |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [New-asset capability audit (2026-12-25)](../../audits/2026-12-25-new-assets-capability-audit.md) | Per-item verdicts, implemented fixes, and known limits for the commit `ecc1689` maps and scenarios (Chinese) |
| [Exact retrace results (2026-12-25)](../../audits/2026-12-25-exact-retrace-results.md)            | Early snapshot-assisted 16-map and 380-scenario retrace record (legacy baseline, Chinese)                    |

## Related sections

- [Architecture Entry](/en/architecture/) — layering, FSM, rendering pipeline, and topology derivation
- [Exact Retrace Pipeline](/en/architecture/exact-retrace-pipeline) — UI-only retrace and verification pipeline
- [User Guide Index](/en/guide/) — end-to-end workflows
- [Verification Reports](/en/audits/) — all verification and capability reports
