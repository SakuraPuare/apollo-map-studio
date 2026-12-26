---
title: Architecture Patterns and Boundaries（2026-12-24）
description: Layering, mutation pipeline, element descriptors, and IO boundaries used by Apollo Map Studio.
---

# Architecture Patterns and Boundaries

Status: active (2026-12-24)

This document codifies the layering and design patterns used by Apollo Map Studio.
The goal is consistent ownership, not ceremony: prefer small pure functions and
explicit registries over generic base classes or a DI container.

## Layers

| Layer       | Directory                       | Responsibility                                                              | May depend on                  |
| ----------- | ------------------------------- | --------------------------------------------------------------------------- | ------------------------------ |
| Types       | `src/types/`                    | Pure types and discriminated unions                                         | nothing runtime                |
| Domain      | `src/core/`                     | Geometry, elements, derive rules, overlap, topology, FSM, worker algorithms | `types`, `config`, pure libs   |
| IO / Ports  | `src/io/`                       | Protobuf/OpenDRIVE/scenario codecs, worker protocols, file ports            | `types`, `core`, pure libs     |
| Application | `src/application/`              | Store orchestration, dialogs, progress, import/export controllers           | `store`, `io`, `core`, `types` |
| State       | `src/store/`                    | Zustand stores and mutation pipeline                                        | `core`, `types`, `lib`         |
| UI          | `src/components/`, `src/hooks/` | React presenters, view-model hooks, event routing                           | everything above               |

Hard rules (enforced by `eslint.config.js` for `core/` and `io/`):

- `core/` must not import `store/` or `components/`.
- `io/` must not import `store/` or `components/`; orchestration lives in `application/`.
- `types/` is type-only.
- Worker code must not read UI stores; pass a serializable snapshot.

## Standard patterns

### 1. Registry / Descriptor

Use a registry when multiple modules need the same entity/action/view metadata.

- `src/core/elementDescriptors.ts` — single source of truth for entity metadata and drawable capabilities.
- `src/core/actions/registry/` — action definitions, menu/keybinding/palette derivation.
- `src/core/workspaceViewRegistry.ts` — panel/sidebar view registration and cached snapshots.
- `src/core/elements/derive/rules/` — rule registry keyed by element type.

New entity types must be registered once in the descriptor registry; do not
add parallel switch tables.

### 2. Strategy

Per-element behavior (geometry, derive, overlap, render, export) is selected by
element type strategy functions/maps, not `if (type === ...)` chains spread across
layers. Keep each strategy in its owning module and dispatch through a map.

### 3. Command / Action

UI and keybindings execute action IDs through `useActionDispatcher`, never by
calling low-level mutations from menu components. Action definitions are data;
handlers are thin adapters over application/store operations.

### 4. Unit of Work / Mutation Pipeline

All map mutations go through the store mutation pipeline
(`src/store/mapMutationPipeline.ts`):

1. apply entity changes/removals
2. reconcile topology for affected lane/junction entities
3. reconcile overlaps for dirty entities
4. regenerate affected road boundaries
5. invalidate lane caches
6. publish the new entity map in one store transaction

Do not manually repeat this sequence inside individual actions.

### 5. Ports & Adapters

- Apollo IO: `ApolloIOBridge` is the worker port; `io/proto/*` are codecs/adapters.
- Projection prompts, progress reporting, dialogs, and store updates are wired by
  `src/application/` controllers, not by IO modules.
- Tests inject fake bridges/ports instead of mutating module state.

### 6. Pipeline

Import/export is a staged pipeline:

`decode → project → adapt to entities → enrich → encode`

Each stage is a pure function or worker request; the controller only orchestrates
and reports progress.

### 7. State Machine

Editor interaction state remains an XState machine (`src/core/fsm/`). UI hooks
read state from the actor; domain mutations do not depend on FSM internals.

### 8. Result / Error contract

- Pure domain functions return `null`/`undefined` for "no result" or a typed value.
- IO/worker/application boundaries throw `Error` with a stable message or return a
  typed failure object; do not mix silent empty results with thrown errors.
- Worker responses carry structured error codes/messages.

## Anti-patterns to avoid

- Generic `BaseService` / `BaseRepository` inheritance.
- A DI container; prefer explicit constructor/factory injection for ports.
- Store reads from `core/` or `io/`.
- Duplicating derive/reconcile pipelines in individual store actions.
- Adding entity-type `if/switch` tables in more than one layer.
- UI components calling low-level mutation helpers directly instead of actions/hooks.
