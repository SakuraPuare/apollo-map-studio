---
title: Design Specs
description: Focused Apollo Map Studio design notes that sit outside the regular guide and architecture flow.
---

# Design Specs

This section collects focused engineering design notes for maintainers who need to review a proposal, understand trade-offs, or continue related implementation work.

| Document                                                                                                          | Purpose                                                                                                                                           |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Viewport Culling Design](./specs/2026-04-02-viewport-culling-design.md)                                          | RBush + MapLibre source update strategy for viewport-limited rendering on large maps                                                              |
| [Architecture patterns and constraints (2026-12-24)](../../superpowers/specs/2026-12-24-architecture-patterns.md) | Layering, mutation pipeline, element descriptors, and IO boundaries — architecture patterns and invariants (Chinese spec; English mirror pending) |
| [New-asset capability audit (2026-12-25)](../../audits/2026-12-25-new-assets-capability-audit.md)                 | Commit `ecc1689` new map/scenario per-item verdicts, implemented fixes, and remaining limits (Chinese report)                                     |
| [Exact retrace results (2026-12-25)](../../audits/2026-12-25-exact-retrace-results.md)                            | 0.25 m target generation, 16/16 map and 380/380 scenario exact verification, recording and gallery results (Chinese report)                       |
