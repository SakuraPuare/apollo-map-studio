---
title: Audits Index
description: Entry point for Apollo Map Studio audits, full blank-workspace retraces, and field-exact retrace results — new-asset capability audit, blank retrace results, and exact retrace verification.
---

# Audits

This directory collects acceptance and capability reports: the new-asset import/scenario capability audit, full real-UI retraces of every map and scenario from a blank workspace, and field-by-field exact retrace conclusions against 0.25 m downsampled targets.

| Document                                                                                          | Contents                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [New-asset capability audit (2026-12-25)](../../audits/2026-12-25-new-assets-capability-audit.md) | Commit `ecc1689` added 10 maps, 11 2026CCF finals scenarios, and metadata refreshes for 4 existing maps: per-item capability verdicts, implemented fixes, round-trip results, and remaining limits.                                                                                                                          |
| [Blank retrace / full results (2026-12-25)](../../audits/2026-12-25-blank-retrace-results.md)     | First-round geometry/entity-level retrace results: 16 maps (0.25 m downsampled recipes) and 20 scenario sets / 380 scenarios retraced from a blank workspace through the real UI, with timings, limits, and reproduction commands.                                                                                           |
| [Exact retrace results (2026-12-25)](../../audits/2026-12-25-exact-retrace-results.md)            | Full field-by-field exact retrace: 16 maps and 380 scenarios exported and deep-compared against canonical 0.25 m downsampled targets (floating-point-only differences), plus all operation videos recorded; includes the `preserveDerived` invariant, snapshot precision steps, Sunnyvale sharding, and acceptance commands. |

## Related guides

- [Exact retrace and verification guide](../guide/exact-retrace-and-verification.md) — steps, commands, environment variables, and acceptance flow.
- [Map snapshot and downsampling](../guide/map-snapshot-and-downsampling.md) — Toolbox downsampling and the "Apply exact map snapshot" dialog.
- [Exact retrace pipeline architecture](../architecture/exact-retrace-pipeline.md) — target build, real-UI drawing, snapshot restore, strict comparator, and media pipeline.
- [Operation videos](../guide/operation-videos.md) and [operation video gallery](../../guide/retrace-gallery.md) — real-UI recordings and animated WebP thumbnails for every operation.
- [exact-map-cli reference](../reference/exact-map-cli.md) and [retrace scripts reference](../reference/retrace-scripts.md) — CLI flags and default paths.

> The three audit reports above currently live on the Chinese site; the English mirrors of the guides and references link to the authoritative report pages.
