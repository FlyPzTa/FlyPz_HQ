# FLYPZ MOMENT HUNTER — Project Preparation

**Status:** Pre-Builder preparation complete; Base44 implementation not started.  
**Preparation branch:** `project/moment-hunter-prebuild-2026-11-29`  
**Primary implementation target:** Existing FlyPz Studio  
**Publishing integration:** Existing FlyPz Growth Engine

## Read in this order

1. [Existing system audit](00-existing-system-audit.md) — what was actually verified, what remains unknown.
2. [Architecture and data model](01-architecture-and-data-model.md) — proposed boundaries, entities, Moxie contract and low-resource behavior.
3. [Base44 Builder handoff](02-base44-builder-handoff.md) — concise implementation brief.
4. [Test and rollout plan](03-test-and-rollout-plan.md) — acceptance, regression, resource and publishing gates.
5. [Detailed Base44 build prompt](04-detailed-base44-build-prompt.md) — comprehensive, ready-to-submit prompt with prior FlyPz project knowledge and strict reuse/resource constraints.

## Non-negotiable project decisions

- Moxie is the only active FlyPz AI co-host. Veya / FlyPz Sidekick Veya is retired.
- No duplicate Twitch listener, bot, OAuth owner, chat client or co-host runtime.
- Extend FlyPz Studio; reuse Growth Engine publishing entities and workflow.
- Preserve all existing FlyPz behavior and data, including unrelated music intelligence.
- Low-resource mode ON; owner-triggered work only; no continuous capture or background video analysis.
- $0-first; no paid AI, cloud GPU, paid storage, new hosting, database, queue, scheduler or persistent worker by default.
- Human approval for every platform/content version/destination; DRY_RUN by default.
- No public publishing during implementation or tests.

## Current state

The repository preparation branch and five supporting documents have been created and read back from GitHub successfully. The default branch was not changed.

Base44 entity schemas and selected records/connectors were inspected read-only. No Base44 app was edited, no Builder credits were used, no credentials were changed, no runtime was deployed, and no content was published.

## Important blockers before implementation

- Inspect existing clip API backend implementations; frontend references alone are insufficient.
- Verify Moxie's actual event interface and runtime ownership.
- Verify Twitch authorization/scopes; Studio's Twitch connector was reported disconnected and relevant diagnostics were blocked.
- Inspect Chromebook/Crostini storage, FFmpeg and resource headroom.
- Verify Growth Engine platform adapter behavior and authorization per destination.
