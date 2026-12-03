# FLYPZ MOMENT HUNTER — Project Preparation

**Status:** Initial additive Studio foundation built; Moxie integration and live automation remain blocked pending authoritative runtime evidence.  
**Preparation branch:** `project/moment-hunter-prebuild-2026-11-29`  
**Primary implementation target:** Existing FlyPz Studio  
**Publishing integration:** Existing FlyPz Growth Engine

## Read in this order

1. [Existing system audit](00-existing-system-audit.md) — original verified baseline and unknowns.
2. [Architecture and data model](01-architecture-and-data-model.md) — responsibility boundaries, entities, Moxie contract and low-resource behavior.
3. [Base44 Builder handoff](02-base44-builder-handoff.md) — concise implementation brief.
4. [Test and rollout plan](03-test-and-rollout-plan.md) — acceptance, regression, resource and publishing gates.
5. [Detailed Base44 build prompt](04-detailed-base44-build-prompt.md) — comprehensive Studio integration prompt.
6. [Moxie integration boundary audit](05-moxie-integration-boundary-audit.md) — latest read-only audit of Studio, FLYPZ REACTIVE, and accessible project source.

## Non-negotiable project decisions

- Moxie is the only active FlyPz AI co-host. Veya / FlyPz Sidekick Veya is retired.
- No duplicate Twitch listener, bot, OAuth owner, chat client, EventSub listener/service, or co-host runtime.
- Extend FlyPz Studio; reuse Growth Engine publishing entities and workflow rather than duplicating publishing.
- Preserve all existing FlyPz behavior and data, including unrelated music intelligence.
- No rolling buffer, continuous capture, automatic background capture, or continuous transcription.
- $0-first; no paid AI, cloud GPU, paid storage, new hosting, database, queue, scheduler or persistent worker by default.
- Owner-triggered processing; one active media-processing/render operation at a time; bounded work and cleanup.
- Human approval for every platform/content version/destination; DRY_RUN by default.
- No public publishing during implementation or tests.

## Current implementation state

- FlyPz Studio now has the Moment Hunter navigation/page, Moment Vault, manual moment marking, editable candidate details, explainable scoring, owner review states, and a sticky review action bar.
- Additive `MomentCandidate` and `MomentSignal` entities are present.
- Responsive row layout and keyboard-focus behavior have been refined.
- Vault load failures now show a retryable error instead of an empty-state illusion; post-save refresh failures are isolated from the write result.
- Marker creation validates non-negative offsets and positive durations, and best-effort deletes partial candidate/signal records if the multi-step save fails.
- The explainable score weights now total exactly 100 at their maximum rather than exceeding 100 and being silently clamped.
- Retired Veya UI/route/helpers were removed; historical schema fields remain dormant for audit compatibility.
- A misleading score explanation was corrected so it no longer names unverified external signal sources.
- Studio currently reports Base44 preview status `ready`; this is not a production deployment or an independent local build/test.
- Moment Hunter reliability checkpoints: `6b0d436b577ccc8169f807c1` (load retry, partial-save cleanup, score calibration) and `6b0d4586dd3729bed12eb7f5` (offset validation and safe record cleanup).
- Latest integration checkpoints: `6b11e7700a08be25ece9d109` (least-privilege Twitch consent and correct stream-key endpoint) and `6b11e81dfbf164708cd2f0b7` (server-only Twitch token records and owner-scoped access).
- Studio `low_resource_mode` was observed OFF and was not changed. The saved theme remains Dark; the prepared Light palette requires the user to select Light in existing settings.
- The initial Builder implementation turn consumed approximately 2.14 Builder credits. Later direct source edits and checkpoints used no additional Builder credits.

## Current blockers

- No authoritative Moxie event interface has been found in the inspected Studio source or accessible FlyPz app/repository source. Do not invent an API or create another listener.
- FLYPZ REACTIVE contains an existing Twitch EventSub overlay-alert path, but it does not subscribe to Twitch chat messages, contains no Moxie integration, and had zero TwitchConnection/EventLog records in the inspected snapshot. It is not a verified Moxie event source.
- Studio's first-party FlyPz Engine provider is active in configuration but has no endpoint and remains unconfigured. It is a separate on-demand media engine, not a Moxie runtime.
- Studio's Twitch secret names are present, but their values were not read or validated. No Twitch account is linked and no OAuth authorization was performed. The existing OAuth flow now requests only `channel:read:stream_key`; Twitch callback URL registration remains unverified.
- Growth Engine remains a separate app. No Moment Hunter cross-app handoff or public publishing has been performed.
- Automatic trimming/rendering and platform publishing remain unimplemented; manual workflow/export is the current boundary.
- No independent `npm run build` or manual browser interaction test has been completed after the latest direct code refinements. The Base44 status reports `ready`, but also reports an outstanding `set_secrets` user-input request from an earlier Builder operation; no secrets were changed in this work.

## Repository and release state

- Changes remain on the preparation branch; the default branch was not changed.
- No pull request was opened.
- No production deployment, credential change, new listener/worker, or public post was performed.
- Continue with small, reversible changes and checkpoint each completed edit group.


## Latest source hardening (2026-11-30)

A further narrow reliability pass was applied directly to the existing Studio source, without another Builder run:

- Moment edit now rejects non-finite or negative start/end offsets and still requires the end to follow the start when both are supplied.
- Moment deletion removes all matching `MomentSignal` rows through the documented filtered `deleteMany` operation before deleting the candidate. If signal cleanup fails, the candidate remains available for retry.
- Media Library linking now guards against a repeated/stale export when `exported_asset_id` is already set.
- Saved source was read back and the three changes were confirmed. Base44 status reported `ready` and the updated preview was opened.
- Checkpoint: `6b0d4586dd3729bed12eb7f5` (`Moment Hunter — validated offsets and safe record cleanup`).

This is not a build or browser acceptance result. Independent `npm run build` and hands-on interaction testing remain outstanding; no deployment or publishing was performed.
