---
title: Verification Reports Index
description: Entry point for Apollo Map Studio verification and capability reports — new-asset capability audit, retrace verification records, and the current UI-only retrace and strict verification methodology.
---

# Verification Reports

This section collects formal acceptance, capability, and fidelity records. The current verification method is **UI-only**:

- Map geometry is drawn through the real interface, and non-geometry fields are written through Inspector forms and the Toolbox bulk entity-attributes sheet;
- Scenarios are authored through semantic forms, the ScenarioPropertiesEditor form tree, and per-field JSON editing for unknown fields;
- No target snapshot import and no full Raw JSON template paste are used;
- The verifier compares non-geometry fields strictly and reports numeric geometry deviation.

::: warning Legacy report status
The dated retrace reports below record an earlier workflow based on an exact map snapshot and scenario Raw JSON templates and are retained only as historical baselines. Current UI-only final results are in [Pure-UI accept results (2026-12-26, zh)](../../audits/2026-12-26-pure-ui-retrace-results.md).
:::

| Document                                                                                          | Contents                                                                                                                                                                                                                                                     | Status              |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------- |
| [Pure-UI retrace results (2026-12-26, zh)](../../audits/2026-12-26-pure-ui-retrace-results.md)    | Final UI-only acceptance: 16/16 maps with zero non-geometry/entity-set/geometry-missing diffs plus metric geometry deviation, and 380/380 scenarios passing strict JSON semantics verification (Chinese).                                                    | Current             |
| [New-asset capability audit (2026-12-25)](../../audits/2026-12-25-new-assets-capability-audit.md) | Commit `ecc1689` added 10 maps, 11 2026CCF finals scenarios, and metadata refreshes for 4 existing maps: per-item capability verdicts, implemented fixes, round-trip results, and known limits (Chinese).                                                    | Current             |
| [Blank retrace / full results (2026-12-25)](../../audits/2026-12-25-blank-retrace-results.md)     | First-round geometry/entity-level retrace record: 16 maps (0.25 m downsampled recipes) and 20 scenario sets / 380 scenarios, with timings, limits, and reproduction commands; road grouping, topology, attributes, and overlaps were not verified (Chinese). | Superseded (legacy) |
| [Exact retrace results (2026-12-25)](../../audits/2026-12-25-exact-retrace-results.md)            | Snapshot-assisted exact retrace historical baseline: 16 maps and 380 scenarios deep-compared against 0.25 m downsampled targets, with all operation videos recorded; relies on exact snapshot import and Raw JSON templates (Chinese).                       | Superseded (legacy) |

## Related guides

- [Exact retrace and verification guide](../guide/exact-retrace-and-verification.md) — current UI-only workflow, commands, environment variables, and acceptance steps.
- [Map downsampling and bulk attributes](../guide/map-downsampling-and-attributes.md) — Toolbox 0.25 m downsampling, the `preserveDerived` invariant, the bulk entity-attributes sheet, and Inspector controls.
- [Exact retrace pipeline architecture](../architecture/exact-retrace-pipeline.md) — target build, real-UI drawing, attribute completion, strict comparator, and media pipeline.
- [Operation videos](../guide/operation-videos.md) and [operation video gallery](../../guide/retrace-gallery.md) — operation recording, animated WebP conversion, and gallery.
- [exact-map-cli reference](../reference/exact-map-cli.md) and [retrace scripts reference](../reference/retrace-scripts.md) — CLI flags and default paths.
- [MapAttributesDialog](../api/components/map-attributes-dialog.md) — bulk entity-attributes dialog API and TSV formats.

> The dated reports above are maintained on the Chinese site; the English pages link to the authoritative report pages.
