# FLYPZ MOMENT HUNTER — Base44 Builder Handoff

This is the implementation brief to submit to Base44 Builder after reviewing the current app and confirming the target app. The builder has not been run by this preparation work.

## Recommended implementation target

Primary: **FlyPz Studio** (`6b04103051d7b66918f4145d`)

Publishing integration: **FlyPz Growth Engine** (`6b0aa01faf3e73a47cb39285`)

Do not create a brand-new standalone app unless the existing apps cannot support the required separation and permissions. First extend Studio with discovery/review features and link to the existing Growth Engine draft/approval/publishing flow.

## Exact builder brief

Build FLYPZ MOMENT HUNTER as a carefully integrated feature inside the existing FlyPz Studio app. This is an important project, so work methodically and preserve all existing FlyPz functionality.

The product discovers promising moments from my Twitch streams in two ways: (1) live capture using owner-triggered clips/manual markers and structured event markers from my existing AI co-host, and (2) post-stream review of recordings or clips that I explicitly select/import. It should identify candidate moments, explain why they were selected, score them transparently, organize them in a Moment Vault, let me review/edit them, and prepare platform-specific content drafts.

CRITICAL IDENTITY AND RUNTIME RULES:
- Moxie is the sole active FlyPz AI Twitch co-host.
- Veya / FlyPz Sidekick Veya is retired. Do not create, restore, reference as an active identity, or depend on Veya in any way.
- Integrate with Moxie's existing runtime only after inspecting its real current interface.
- Do not create a second Twitch chat listener, Twitch bot account, OAuth owner, chat client, always-on worker, or duplicate co-host service.
- Do not assume that a Twitch connector or credential is configured. Verify current connection state and required scopes before implementing.
- Moxie should send structured event markers to Moment Hunter. Moment Hunter must not independently listen to Twitch chat.

PRESERVATION:
- Inspect the existing FlyPz Studio app, all relevant entities, pages, backend functions, integrations, and current clip/recording flows before changing anything.
- Preserve existing BroadcastSession, Clip, Recording, MediaAsset, TwitchAccount, ProductionProvider, StudioConfig and DiagnosticRun data and behavior.
- Preserve the existing FlyPz Growth Engine. Reuse its ContentDraft, ContentApproval, PublishingAccount, PublishingJob, PublishedPost and CampaignAnalytics entities/workflows. Do not create duplicate content or publishing tables.
- Do not delete, rename, migrate destructively, or overwrite unrelated features.
- Make the smallest additive changes possible. If a schema change could break existing records or UI, stop and explain before applying it.

RESOURCE RULES:
- This must be zero-cost-first.
- Low-resource mode must default ON.
- No continuous recording, no rolling buffer, no background video scanning, no continuous transcription, no automatic full-stream uploads, no cloud GPU, no paid AI/storage/rendering, and no idle processing.
- Owner selects source media and starts processing.
- One processing/render job at a time initially, with cancel/pause, file/duration limits, bounded retries, and cleanup.
- Reuse existing local FFmpeg only if verified; do not install or run a persistent heavy service.

LIVE AND POST-STREAM FEATURES:
- Live: manual clip button/hotkey or owner-triggered clip using an already verified existing path; manual moment marker; Moxie event marker ingestion; timestamp and stream context.
- Post-stream: select existing Recording/Clip/MediaAsset or explicitly import one file; analyze/index only that selected media; produce candidate timestamps and evidence; allow manual trim.
- Do not claim automated scene understanding unless implemented and tested.

MOMENT VAULT:
- Candidate queue with thumbnail/preview when available, source, stream/session, timestamps, duration, score, reasons, signal evidence, status, notes, and review controls.
- Filters for stream/date, source, event type, score, and status.
- Owner can approve candidate for editing, reject, archive, or save for later.
- Avoid false precision: explain scores and show missing signal coverage.

EDITING:
- Manual trim, preview, title, caption, subtitle correction, thumbnail, optional branding, and exports for 9:16, 16:9 and 1:1.
- Reuse existing media assets and clip/finalization paths after verifying their backend behavior.
- Queue only when owner starts it; one render at a time in low-resource mode.

SOCIAL CONTENT:
Prepare platform-specific drafts for YouTube Shorts, TikTok, Instagram Reels, Facebook Reels, X, Bluesky, Mastodon, Discord, Telegram and Threads. Platform support must be capability-gated. If API publishing is unavailable, offer manual export or send-to-review where supported. Never promise all platforms can be auto-published.

HUMAN APPROVAL:
- Every platform draft requires explicit owner approval.
- Approval must bind to exact content version, media version, platform and destination.
- Editing any of those invalidates approval.
- Keep DRY_RUN enabled by default.
- Never publish automatically based on score, schedule, or AI suggestion.
- Never claim a post is published without a verified platform response and stored publication result.
- Keep separate platform approval records and audit history.

Moxie event schema is not yet verified. First inspect the current Moxie integration. If a new event contract is needed, propose a versioned, authenticated, deduplicated event payload and wait for confirmation of the existing runtime path. Do not create a second service.

BUILD APPROACH:
1. Audit and report the existing architecture before edits.
2. Identify reusable backend functions and verify their behavior.
3. Propose the exact additive schema changes before applying them.
4. Implement a read-only Moment Vault/review UI first.
5. Add manual markers and owner-selected post-stream import next.
6. Add Moxie event ingestion only through the existing runtime.
7. Add bounded editing/rendering.
8. Link to existing Growth Engine drafts and approvals.
9. Add platform adapters only where actual authorized integrations exist.
10. Run tests and report verified, blocked and untested items separately.

ACCEPTANCE:
- No duplicate Twitch listener, OAuth owner, bot or Moxie runtime.
- No Veya references or components.
- Existing FlyPz features/data preserved.
- Manual live marker and owner-selected post-stream source work.
- Candidate evidence and score explanations are visible.
- Low-resource mode is ON and processing is owner-started/bounded.
- Editing a draft invalidates prior approval.
- No public post occurs without explicit per-platform owner approval.
- Dry-run and failed states are truthful.
- All tests and remaining credential/platform prerequisites are documented.

Before making any destructive, cross-app, credential, deployment, or public-publishing change, stop and ask me. Do not publish anything during the build.
