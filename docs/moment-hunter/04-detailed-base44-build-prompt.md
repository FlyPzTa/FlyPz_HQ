# FLYPZ MOMENT HUNTER — Detailed Base44 Build Prompt

**Target:** Existing FlyPz Studio app (do not create a new app).
**Publishing integration:** Existing FlyPz Growth Engine.
**Status:** Prepared handoff only. Do not submit or deploy without the owner's explicit instruction.

## Mission

Build FLYPZ MOMENT HUNTER as a lightweight, additive feature in the existing FlyPz Studio application. Its job is to help the owner find worthwhile moments in explicitly selected FlyPz streams or recordings, review and edit them, and prepare platform-specific content drafts. Reuse the existing FlyPz ecosystem and its prior project knowledge. Do not rebuild capabilities that already exist.

This is an important project. Work carefully, inspect before changing, preserve existing behavior, and report verified facts separately from assumptions and blockers.

## 1. Use existing FlyPz project knowledge

Treat the following as existing project context to inspect and reuse, not as permission to assume every component is currently operational:

- GitHub repository: FlyPzTa/FlyPz_HQ.
- Existing clip workflow concepts and frontend route references:
  - GET /api/clips
  - POST /api/clips/upload
  - PATCH /api/clips/{id}
  - DELETE /api/clips/{id}
  - POST /api/clips/{id}/finish
  - POST /api/clips/{id}/logo
- Existing Studio entities: BroadcastSession, Clip, Recording, MediaAsset, TwitchAccount, ProductionProvider, StudioConfig, DiagnosticRun.
- Existing Studio low_resource_mode setting. Reuse it and keep it enabled by default.
- Existing Growth Engine entities: ContentDraft, ContentApproval, PublishingAccount, PublishingJob, PublishedPost, CampaignAnalytics.
- Existing promotion destinations and workflows should be reused where they exist. Existing project context includes YouTube, TikTok, Instagram, Facebook, X, Bluesky, Mastodon, Discord, Telegram and Threads as desired destinations; actual publishing capability must be verified per account and connector.
- Existing promotion process is zero-cost-first, dry-run-first, draft-and-approval-first. Do not spend money or publish publicly during implementation.
- Creator context: Twitch channel flypztaog; timezone America/Los_Angeles; game/community focus includes MW4, CMG and Halo. Do not inject unrelated game tags such as Warzone unless the owner adds them.
- Existing FlyPz runtime and integrations must be preserved. Do not remove unrelated music intelligence or other established FlyPz capabilities.

Important audit facts from previous read-only inspection:
- FlyPz Studio app ID: 6b04103051d7b66918f4145d.
- FlyPz Growth Engine app ID: 6b0aa01faf3e73a47cb39285.
- Studio has schemas for BroadcastSession, Clip, Recording, MediaAsset, TwitchAccount, ProductionProvider, StudioConfig and DiagnosticRun.
- Growth Engine already has ContentDraft, ContentApproval, PublishingAccount, PublishingJob, PublishedPost and CampaignAnalytics.
- A prior query found no BroadcastSession, Clip, Recording or MediaAsset records in the audited Studio query; do not assume the live environment has no local media or other unqueried data.
- Studio diagnostic records previously showed database reads passing but provider reachability, Twitch authorization and Twitch application credentials blocked. Connector catalogs previously showed several disconnected services. Re-check current status; do not assume credentials or permissions are available.
- Existing frontend references to /api/clips do not prove the private backend endpoints are deployed, correct, secure or operational. Inspect backend code and runtime behavior before reuse.
- Existing schema enum value sidekick_mega is legacy metadata only. It does not identify the active co-host and must not be used to recreate a retired identity.

## 2. Absolute identity and runtime rules

- Moxie is the sole active FlyPz AI Twitch co-host.
- Veya / FlyPz Sidekick Veya is retired. Do not create, restore, reference as an active identity, or depend on it.
- Existing Twitch account context includes flypzsidekick, which is an existing account identity, not permission to create another account. Verify the current authoritative runtime and account ownership.
- Do not create a second Twitch listener, Twitch bot account, OAuth owner, chat client, EventSub subscription service, co-host service, daemon, always-on worker, or parallel runtime.
- Moment Hunter must not independently listen to Twitch chat.
- Moxie may provide structured event markers through its existing runtime only after the actual current integration contract is inspected and verified.
- The proposed event schema in project documentation is illustrative, not an implemented API. Do not assume it exists.
- If no existing Moxie event interface is available, stop and report the smallest change required in the authoritative Moxie runtime. Do not build a separate bridge service.

## 3. Hard resource and cost limits

The product must make FlyPz smarter, not heavier.

- Zero-cost-first. No new paid subscriptions, AI APIs, storage, hosting, GPU, render services, or metered dependencies by default.
- No new database or infrastructure if the existing Base44 entities and app architecture can support the feature.
- No continuous recording, rolling video buffer, screen capture, background video scanning, continuous transcription, automatic full-stream upload, or idle processing.
- No persistent analysis/render worker, scheduler, queue service, or always-on process.
- Owner explicitly selects media and starts any processing.
- One active media-processing/render operation at a time initially.
- Low-resource mode ON by default; use the existing Studio setting rather than introducing a duplicate setting.
- Provide cancel/stop behavior, bounded input size and duration, bounded retries, and temporary-file cleanup if processing is implemented.
- Reuse existing local FFmpeg only after confirming it is already installed and compatible. Do not install a heavy dependency or launch a persistent process.
- If a requested feature cannot be delivered within these limits, show it as unavailable/manual rather than adding infrastructure.

## 4. Mandatory audit-before-edit sequence

Before changing anything:

1. Inspect the current FlyPz Studio pages, entities, schemas, relationships, backend functions, API routes, connectors, permissions, storage patterns and deployment status relevant to clips, recordings and media.
2. Inspect Growth Engine's existing draft, approval, publishing account, job, post and analytics workflows, including their platform enums, server functions, RLS/permissions and idempotency behavior.
3. Search the accessible repository/project files for existing reusable code and documentation. Do not infer backend behavior from frontend references.
4. Verify current connector/account states and scopes. Never expose or copy secrets into client code, entity rows, logs or Git.
5. Verify the actual Moxie event interface and ownership of the current Twitch runtime. Do not create a second listener.
6. Identify existing UI/components and reuse them. Identify existing fields and entity models before proposing new ones.
7. Produce an audit report listing: reused components, verified backend paths, unverified assumptions, proposed changes, resource implications, permissions, and blockers.

Do not proceed with schema or backend changes if inspection is incomplete or reveals a destructive migration, uncertain data ownership, missing permissions, or risk to an existing runtime. Ask the owner before destructive, cross-app, credential, deployment or public-publishing changes.

## 5. Minimal product scope

### A. Moment Vault

Add a Moment Hunter section/page within FlyPz Studio using existing app navigation and design conventions.

Each candidate should show, when available:
- title and status;
- source media and stream/session;
- capture method;
- start/end timestamp or offsets and duration;
- thumbnail/preview if already available;
- explainable score and reasons;
- supporting signals/evidence;
- notes and review history.

Owner actions: open/preview, edit metadata, approve for editing, reject, archive, save for later. Provide useful filters for status, stream/date, capture source, event type and score.

Do not invent thumbnails, evidence or timestamps. Clearly distinguish missing information from zero values.

### B. Live moment markers

Only implement live markers using an already verified existing path:
- owner-triggered manual marker/button/hotkey, if a safe existing mechanism is available;
- existing owner-triggered clip workflow, if backend implementation is verified;
- structured Moxie markers from Moxie's authoritative runtime, only after its actual interface is verified.

A marker stores event type, timestamp/stream offset, session reference and concise sanitized context. It does not trigger a new Twitch chat connection or start continuous recording.

If live clip creation is not currently available, allow a lightweight timestamp marker or mark the capability blocked. Do not pretend the clip was captured.

### C. Post-stream discovery

Allow the owner to choose one source:
- existing Recording;
- existing Clip;
- existing MediaAsset;
- one explicitly imported media file;
- an authorized Twitch VOD only if current API access and permissions are verified.

Process only the selected asset after owner confirmation. No batch ingestion of all recordings and no automatic background scan.

If automated media analysis is unavailable without new dependencies, provide manual timestamp/trim workflow and signal-assisted candidate review. Do not claim scene understanding that has not been implemented and tested.

### D. Explainable prioritization

Use a transparent heuristic only when supporting evidence exists. Suggested factors:
- gameplay/action;
- viewer/chat reaction signal;
- Moxie interaction signal;
- uniqueness;
- short-form storytelling potential;
- community relevance.

Display which factors contributed and which were unavailable. Do not fabricate chat reaction, viewer count, confidence or gameplay events. Avoid false precision. The owner can override the score or dismiss a candidate.

### E. Lightweight editor and export

Reuse the existing Clip and MediaAsset pipeline and any verified existing editor/finalization endpoints. Provide, where already supported:
- manual start/end trim;
- preview;
- title and caption;
- subtitle correction if subtitles are supplied or already generated;
- thumbnail selection;
- optional existing FlyPz branding;
- aspect ratios 9:16, 16:9 and 1:1;
- export to an existing media asset.

Do not add automatic transcription or cloud rendering by default. Render only when owner-started, one job at a time, under low-resource mode. If rendering requires a missing external dependency, report the limitation and provide a manual export path.

## 6. Data model: reuse first, add only if necessary

First check whether existing schemas can represent the feature. Do not create duplicate Clip, Recording, MediaAsset, ContentDraft, Approval, PublishingAccount, PublishingJob, PublishedPost or analytics entities.

If no equivalent exists, propose the smallest additive Studio entities:

### MomentCandidate
Potential fields only as needed:
- title;
- status;
- capture_mode;
- existing BroadcastSession ID;
- existing Recording ID, Clip ID or MediaAsset ID;
- start_offset_sec, end_offset_sec, duration_sec;
- captured_at;
- score and score_reasons;
- owner_notes;
- Moxie event IDs;
- created_by/owner reference.

### MomentSignal
Potential fields only as needed:
- existing stream session reference;
- optional MomentCandidate reference;
- source (moxie, owner, verified Twitch metadata, or selected-media analysis);
- event_type;
- occurred_at;
- offset_sec;
- sanitized summary;
- optional confidence;
- bounded sanitized metadata.

Do not add MomentAnalysisRun unless inspection proves a real asynchronous task is needed and it can be implemented without a persistent worker. Prefer synchronous, owner-started, bounded processing.

Before adding any entity or field, show the exact schema diff, relationship model, indexes, access rules and migration/backfill implications. Preserve all existing records and defaults. No destructive migrations.

## 7. Moxie event handling

Inspect Moxie's actual code/interface first. If a current event path exists, consume it without adding another process. If an outbound hook must be added to the Moxie runtime, make the smallest additive change there only after verifying source ownership and obtaining owner approval.

Event handling must support:
- authenticated/access-controlled producer;
- schema version;
- unique event ID and deduplication;
- existing stream/session ID;
- event type and timestamp/offset;
- bounded sanitized summary/metadata;
- input validation and safe failure behavior.

Never store OAuth tokens, refresh tokens, secrets, raw private chat logs or unnecessary viewer personal information in event records. Never make Moment Hunter connect to Twitch chat.

## 8. Growth Engine handoff and approvals

Reuse Growth Engine's existing ContentDraft, ContentApproval, PublishingAccount, PublishingJob, PublishedPost and CampaignAnalytics. Do not create a parallel publishing system.

Create platform-specific drafts only for platforms supported by the existing schema/workflow. If Mastodon, Telegram or Threads require enum/schema changes, first inspect all UI/backend assumptions and existing data, then propose a non-destructive additive change for owner review. Do not silently mutate enums.

A draft may link to the source MomentCandidate using an existing supported relation or media_refs. Add a source_moment_id only if cross-app references and access controls are confirmed. Avoid copying media bytes between apps.

Desired platforms:
- YouTube Shorts
- TikTok
- Instagram Reels
- Facebook Reels
- X
- Bluesky
- Mastodon
- Discord
- Telegram
- Threads

Each platform's state must be truthful and capability-gated: API publishing available, manual export, send-to-review, disconnected, unsupported or blocked. Do not promise auto-publishing merely because a platform appears in a list.

Approval must be explicit for each platform and bind to the exact content version, media version and destination. Any change to content, media, platform, destination, visibility or schedule invalidates prior approval. DRY_RUN remains ON by default. No automatic publishing from a score, schedule or AI suggestion. Never mark a post published without a verified platform response and stored publication result.

## 9. Privacy, permissions and audit

- Enforce owner-only access to raw recordings, private media and drafts using existing authorization patterns.
- Use least-privilege scopes and existing secret storage.
- Never expose tokens/secrets in frontend code, entity data, logs or Git.
- Sanitize event metadata and limit payload sizes.
- Audit candidate decisions, edits, approvals and publishing attempts.
- Respect existing media retention/deletion behavior; do not silently duplicate or retain files indefinitely.
- Ensure cross-app references cannot expose private media to unauthorized users.

## 10. Testing and rollout

Run tests without public publishing and without changing production credentials.

Required checks:
- Existing Studio pages and clip/recording workflows still function.
- Existing Growth Engine drafts, approvals and publishing workflows still function.
- Existing media and records remain intact.
- No second Twitch listener, bot, OAuth owner, Moxie service or worker is introduced.
- Moxie integration is only claimed working after a real end-to-end event test through its existing runtime.
- Duplicate event delivery is safely deduplicated.
- Manual markers preserve correct timestamps/session references.
- Owner-selected media only is processed.
- Low-resource mode is ON and one-at-a-time limits are enforced.
- Cancel/failure/retry behavior is safe.
- Scores explain their evidence and missing signals.
- Editing a draft/media/destination invalidates approval.
- DRY_RUN is default and no public post occurs during tests.
- Failed/disconnected publishing attempts are never shown as published.
- Platform-specific behavior is tested only where real authorized accounts exist.

Roll out in stages:
1. Read-only audit and UI review.
2. Read-only Moment Vault using existing records.
3. Manual marker and selected-media workflow.
4. Moxie event ingestion through the verified existing runtime.
5. Bounded manual editing/export using verified existing pipeline.
6. Growth Engine draft handoff.
7. Per-platform capability-gated publishing only after separate owner approval.

After each stage, report completed, tested, blocked and not-yet-implemented items. Do not continue past a safety gate.

## 11. Explicitly out of scope

- New standalone app.
- Second Twitch listener/chat client/EventSub owner/bot account.
- Any Veya identity or runtime.
- New co-host or always-on worker.
- Continuous recording, rolling buffer, background scanning or transcription.
- Automatic full-stream upload.
- New hosting, database, queue, scheduler, cloud GPU, paid AI, paid storage or paid render provider.
- Automatic public publishing.
- Destructive schema migrations or changes to unrelated FlyPz functionality.
- Removal or replacement of existing music intelligence or other FlyPz systems.

## 12. Builder response required before implementation

Before applying changes, return:
1. What existing pages, entities, backend functions and integrations will be reused.
2. Which referenced backend paths were actually found and verified.
3. Whether Moxie's actual event interface was found; include the existing integration point without secrets.
4. Exact proposed schema changes, if any.
5. Exact pages/components/functions to add or modify.
6. Confirmation that no new runtime, listener, worker, infrastructure or paid dependency is needed.
7. Resource impact and low-resource safeguards.
8. Security/RLS/permission implications.
9. Test plan and rollback plan.
10. Any blockers requiring owner input.

If any item cannot be verified, state that plainly and stop before making a risky change. Do not deploy, change credentials, submit public posts, spend money, or perform destructive operations.
