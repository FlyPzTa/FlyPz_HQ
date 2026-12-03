# Moment Hunter — Moxie Integration Boundary Audit

**Audit date:** 2026-11-30  
**Scope:** Read-only inspection of FlyPz Studio and accessible FlyPz Base44/GitHub projects, followed by one narrow copy correction in Studio.  
**Status:** Moxie integration remains blocked pending an authoritative event contract.

## Executive decision

Do not create a Twitch listener, EventSub subscription service, chat client, bot, co-host runtime, actor, workflow, daemon, or background worker for Moment Hunter.

Moment Hunter must receive Moxie markers only through Moxie's existing authoritative runtime/interface. No such interface was found in the inspected Studio source or accessible FlyPz project source during this audit. The existing Twitch EventSub code in FLYPZ REACTIVE is a separate overlay-alert pipeline, not evidence of a Moxie event interface.

## Evidence inspected

### FlyPz Studio

- Base44 app: `6b04103051d7b66918f4145d`.
- App status after the narrow copy correction: `ready`.
- Framework: TanStack Start.
- Workspace entitlements reported by Base44: backend functions enabled; workflows disabled; actors enabled. No new workflow or actor was created.
- Studio source search for `Moxie` found only:
  - `base44/entities/MomentCandidate.jsonc`: dormant `moxie_event_ids` field.
  - `base44/entities/MomentSignal.jsonc`: `moxie` enum value.
  - `src/lib/moments.js`: explicit unavailable-signal text and the former generic score explanation.
- Studio source search for `EventSub` found no Twitch EventSub implementation. The only Twitch chat reference in Moment Hunter explicitly says it does not connect to chat.
- `MomentCandidate` and `MomentSignal` both returned zero records during the audit.
- `TwitchAccount` had previously returned zero records in the Studio audit.
- `ProductionProvider` returned only:
  - Active record: FlyPz Engine (first-party), but `base_url` is blank and status is `unconfigured`.
  - Inactive record: Lightstream (transition), also unconfigured.
  - No `sidekick_mega` provider record.
- `StudioConfig` showed no active provider, `low_resource_mode=false`, and `theme=dark`. These settings were not changed.

### Existing FLYPZ REACTIVE app

- Base44 app: `6aff030048d0bae5e165c03e`.
- Source contains an existing Twitch OAuth callback and EventSub webhook:
  - `src/lib/twitch.server.js`
  - `src/routes/api/twitch.callback.js`
  - `src/routes/api/twitch.eventsub.js`
- Its subscription list is limited to:
  - `stream.online`
  - `stream.offline`
  - `channel.follow`
  - `channel.subscribe`
  - `channel.cheer`
  - `channel.raid`
  - `channel.channel_points_custom_reward_redemption.add`
- It does **not** subscribe to `channel.chat.message`.
- The webhook verifies Twitch EventSub signatures, deduplicates message IDs, and writes overlay `EventLog` records. The inspected code does not publish a Moxie marker contract.
- Code search returned no Moxie reference.
- Live read-only queries returned zero `TwitchConnection` records and zero `EventLog` records. Therefore the code path exists, but a live connected Twitch subscription was not evidenced in the inspected data.
- Treat this as an existing, separate overlay-alert integration. Do not duplicate it or silently repurpose it as Moxie's event source.

### Other accessible project source

- Warzone Pulse: no Moxie or EventSub code match; Twitch chat references concern announcements/alerts.
- Dueling District: no Moxie or EventSub code match in the inspected source search.
- Accessible GitHub repositories under FlyPzTa included FlyPz_HQ, Last-Circle-, and Dueling-District. The Moment Hunter material in FlyPz_HQ is documentation on its feature branch; the Last-Circle- repository contains audit/planning documentation but not the production source; Dueling-District was empty at inspection.
- These searches are bounded to the accessible apps and repositories; they do not prove that no Moxie interface exists elsewhere.

## Narrow Studio correction made

In `src/lib/moments.js`, the external-signal score explanation was changed from naming Moxie, Twitch metadata, and media analysis to the neutral wording:

> non-owner signal(s) attached

Reason: the scorer counts all non-owner signal records, but the app has not verified that any named external source is actually connected. The unavailable-signal notice remains explicit.

Checkpoint: `6b0d40f09d3d9eb281866ce1`  
Checkpoint name: `Moment Hunter — neutral external-signal scoring label`

Base44 read-back confirmed the saved text. The app reported `ready` afterward. This was a source edit and checkpoint only—not a production deployment. No Builder AI turn or Builder credits were used.

## Required evidence before Moxie integration

Before writing an adapter, obtain and inspect the authoritative Moxie contract from its actual runtime owner. It must establish:

1. The real event transport and authenticated producer.
2. Stable event IDs and replay/deduplication semantics.
3. Event timestamp semantics and clock source.
4. The exact event types and payload schema.
5. Whether the interface is already running and how Studio is authorized to consume it.
6. A safe, read-only test method that does not create a second listener or runtime.

Then implement only a thin, authenticated, bounded consumer inside an already-existing approved owner path. If that is not possible without creating a second runtime, keep the integration blocked and use owner-triggered manual markers.

## Explicit non-actions

- No Twitch listener, EventSub subscription, chat client, bot, OAuth owner, co-host, actor, workflow, scheduler, daemon, or worker was created.
- No Twitch credentials or secrets were read out or changed.
- No provider record, StudioConfig setting, Growth Engine record, or publishing account was changed.
- No public post or broadcast action was performed.
- No production deployment was performed.
- The existing FlyPz Engine and FLYPZ REACTIVE code paths were not activated or modified.


## Reliability follow-up (same audit date)

After the initial boundary audit, a second narrow Studio-only reliability pass was completed:

- `src/routes/_authed/moments.jsx` now distinguishes a genuine empty vault from a failed data load, displays the error, and offers a retry. Post-write refreshes use the error-contained reload path so a refresh failure does not falsely report that an already-committed status change or asset link failed.
- `src/components/studio/moments/MomentForm.jsx` validates offsets and durations before writing. It tracks candidate and signal creation separately and makes a best-effort rollback if a multi-step marker save fails before the candidate score update completes.
- `src/lib/moments.js` score weights now have a maximum sum of exactly 100: length 25, media readiness 20, session link 10, manual owner judgement 15, owner signals 10, non-owner signals 10, notes 5, draft copy 5.
- Read-back searches confirmed the new error state, rollback code, reload path, and revised score weights in source.
- Base44 app status remained `ready` after these edits.
- New checkpoint: `6b0d436b577ccc8169f807c1` (`Moment Hunter — safer save, load retry, and score calibration`).

This remains source-level verification only. No independent `npm run build`, browser-driven acceptance run, or production deployment was performed. The rollback is best-effort, not a database transaction: if the platform itself refuses a delete during cleanup, a partial record could remain and should be inspected manually.


## Additional Studio reliability pass (2026-11-30)

A subsequent source-level review identified and closed three edge cases unrelated to the Moxie boundary:

- `MomentEditDialog.jsx` now rejects non-finite and negative start/end offsets before updating a candidate; if both are present, end must remain greater than start.
- The Moment Vault delete handler uses the documented Base44 `MomentSignal.deleteMany({ candidate_id })` operation before deleting the candidate. This avoids relying on the page's capped, preloaded signal list and preserves the candidate if signal cleanup fails.
- The Media Library export handler returns early when `exported_asset_id` is already present, preventing repeated linking from a stale/repeated action.

The exact saved source was read back and all three changes were verified. Base44 status reported `ready`; the updated preview was opened. Checkpoint: `6b0d4586dd3729bed12eb7f5`.

No independent build or browser-driven acceptance test has been run. This pass does not change the Moxie conclusion: no authoritative producer contract or authenticated event transport has been verified, so no adapter or listener was added.


## Twitch OAuth and token-storage hardening (2026-12-03)

A read-only review of Studio's existing Twitch integration found two issues in the pre-existing flow:

1. The OAuth request asked for `user:read:email`, `channel:read:stream_key`, and `channel:manage:broadcast`, although the inspected Studio code only uses the stream-key permission. The request now asks only for `channel:read:stream_key`. It does not request chat, email, or channel-management permission.
2. The existing stream-key helper called `GET /helix/channels` and looked for a `stream_key` field. Twitch documents stream-key retrieval at `GET /helix/streams/key?broadcaster_id=...`, with a user access token carrying `channel:read:stream_key`. The helper now calls the documented endpoint and keeps the returned key server-side. References: [Twitch Get Stream Key](https://dev.twitch.tv/docs/api/reference/streams) and [Twitch channel information](https://dev.twitch.tv/docs/api/reference/channels).

A further token-access review found that `TwitchAccount` held access and refresh tokens while its former row-level rules allowed the record owner and app admins to read the entity directly. The entity has now been hardened:

- Added an explicit `owner_user_id` field.
- Closed app-user entity reads and writes; create/update/delete are restricted to a server-only sentinel condition, while trusted server routes use the service-role client.
- Updated server functions to query the account by the authenticated Studio user's `owner_user_id`, and to perform ownership checks before disconnecting or using an account.
- Updated the OAuth callback to bind the account to the user who initiated the state and reject an account already linked to another Studio user.
- Code search confirmed all account reads use the owner-scoped server-side path; no client-side `TwitchAccount.list` calls remain.

The `TwitchAccount` collection was confirmed empty after the schema and code changes, so no existing token records needed migration. No Twitch authorization was performed, no secrets were read or changed, and no test broadcast was sent.

Checkpoints:
- `6b11e7700a08be25ece9d109` — least-privilege OAuth and correct stream-key endpoint.
- `6b11e81dfbf164708cd2f0b7` — server-only token records and owner-scoped access.

Base44 reported the app `ready` and the preview opened successfully. The status response also continues to show an earlier pending `set_secrets` user-input request. The independent shell/build check remains unavailable under the current Base44 plan, so this is source-readback and platform-preview verification, not a full build or end-to-end OAuth test.

This does not unblock Moxie: no authoritative Moxie event producer or transport has been verified, and no chat listener or EventSub subscription was added.
