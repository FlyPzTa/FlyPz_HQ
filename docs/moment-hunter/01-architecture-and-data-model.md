# FLYPZ MOMENT HUNTER — Architecture & Data Model

Status: Proposed design for Base44 implementation review. Not deployed.

## 1. Product boundary

Moment Hunter discovers promising stream moments, organizes evidence, prepares editable media/content packages, and hands approved drafts to the existing publishing system.

It is not:
- a second Twitch bot or chat listener;
- a new co-host;
- a 24/7 recording service;
- an automatic public-publishing agent;
- a replacement for FlyPz Studio or FlyPz Growth Engine.

## 2. System topology

```text
                     EXISTING STREAMING RUNTIME
             Twitch / OBS / current Moxie runtime
                              |
               +--------------+--------------+
               |                             |
       Manual clip trigger            Moxie event markers
       / owner-selected media         (structured signals only)
               |                             |
               +--------------+--------------+
                              |
                     FLYPZ STUDIO
          Existing BroadcastSession / Recording
               / Clip / MediaAsset / Provider
                              |
                    Moment Hunter module
               candidate detection + scoring
                 evidence + owner review
                              |
                  Existing Clip / MediaAsset
                     or linked media URI
                              |
                   FLYPZ GROWTH ENGINE
       ContentDraft -> ContentApproval -> PublishingJob
                    -> PublishedPost -> Analytics
                              |
                   platform-specific posting
                    only after owner approval
```

The Moxie event path is a producer-to-consumer integration. Moment Hunter must not open a second Twitch chat connection.

## 3. Capture modes

### Live session — low-resource first

Allowed initial live inputs:
- Owner-triggered Twitch clip creation using an already-authorized connection, if verified.
- Owner hotkey/button that invokes the existing clip/recording path.
- Moxie's structured event markers (e.g. clutch, funny exchange, chat reaction, co-host moment).
- Stream metadata already available from the authoritative runtime.

Do not add:
- continuous screen capture or a rolling video buffer;
- a second Twitch EventSub/chat listener;
- continuous audio transcription;
- automatic full-stream upload;
- always-on AI/video analysis.

A live marker should record the event timestamp and context only. The owner can later select/create the corresponding media segment.

### Post-stream

Allowed inputs:
- Owner-selected local OBS recording;
- an existing verified Clip or Recording record;
- an owner-provided media file;
- Twitch VOD metadata/media only where current authorization and Twitch API access permit it.

Process one selected asset at a time initially. Index timestamps and create reviewable candidates. Do not automatically ingest every recording or run a background GPU worker.

## 4. Proposed new entities

Before adding entities, inspect whether equivalent schemas already exist in the target Studio app. Do not create duplicates.

### MomentCandidate (new in FlyPz Studio)

Suggested fields:
- `title` (string)
- `status` enum: `captured`, `candidate`, `needs_review`, `editing`, `ready`, `rejected`, `archived`, `failed`
- `capture_mode` enum: `live_marker`, `manual_clip`, `post_stream_recording`, `imported_media`
- `stream_session_id` (string; relation by existing ID)
- `source_recording_id` (string; relation by existing ID)
- `source_clip_id` (string; relation by existing ID)
- `source_asset_id` (string; relation by existing ID)
- `source_uri` (string; only if existing file URI is not sufficient)
- `start_offset_sec`, `end_offset_sec`, `duration_sec` (number)
- `captured_at` (date-time)
- `score` (number, 0–100)
- `score_reasons` (array of strings)
- `owner_notes` (string)
- `moxie_event_ids` (array of strings)
- `created_by` (string/owner identity as appropriate)

### MomentSignal (new in FlyPz Studio)

Suggested fields:
- `stream_session_id` (string)
- `moment_candidate_id` (string, optional)
- `source` enum: `moxie`, `owner`, `twitch_api`, `post_stream_analysis`
- `event_type` string from a controlled vocabulary
- `occurred_at` date-time
- `offset_sec` number
- `summary` string
- `confidence` number, optional
- `metadata_json` string, sanitized and size-limited

Never store Twitch access/refresh tokens, secrets, private chat logs, or unnecessary viewer personal information in MomentSignal.

### Optional MomentAnalysisRun

Add only if asynchronous processing is actually needed after a resource audit. It should be a bounded, resumable job with one active run initially, explicit cancellation, maximum duration, and retry cap. Do not add a persistent worker solely to support it.

## 5. Reuse existing entities

- Use `BroadcastSession` for stream session context.
- Use `Recording` for source recordings.
- Use `Clip` for captured/finalized clip records.
- Use `MediaAsset` for canonical media files and thumbnails.
- Use `ProductionProvider` only as an integration registry after verifying the provider implementation.
- Use Growth Engine `ContentDraft`, `ContentApproval`, `PublishingAccount`, `PublishingJob`, `PublishedPost`, and `CampaignAnalytics` for content distribution.

Do not add parallel ClipAsset, ContentDraft, Approval, PublishingAccount, PublishingJob, or PublishedPost entities.

A minimal link from a Growth Engine ContentDraft to the source MomentCandidate may be added (e.g. `source_moment_id`) after confirming cross-app references and permissions. Existing `media_refs` can carry approved media references if their current contract supports them. Avoid duplicating media bytes across apps.

## 6. Explainable scoring

Initial heuristic score, not an AI black box:
- Gameplay / visible action: 30 points
- Chat reaction signal: 20
- Moxie interaction signal: 15
- Uniqueness / rarity: 15
- Short-form storytelling potential: 10
- Community relevance: 10

Only score factors supported by available signals. Missing signals must not be fabricated. Show a short explanation and confidence/coverage indicator. Let owner override or dismiss candidates. Tune weights only after collecting real review outcomes.

## 7. Review and content lifecycle

```text
CAPTURED
  -> CANDIDATE
  -> NEEDS REVIEW
  -> EDITING
  -> READY
  -> platform-specific ContentDraft
  -> AWAITING APPROVAL
  -> APPROVED (exact content version + exact platform)
  -> QUEUED / PUBLISHING
  -> PUBLISHED (verified result)
```

Alternate terminal/recovery states: REJECTED, ARCHIVED, FAILED, BLOCKED, SAVED FOR LATER.

Rules:
- One approval per platform and content version.
- Any change to caption, media, destination, visibility, or schedule invalidates the prior approval.
- Approval is explicit and owner-controlled.
- No automatic public post, even if a draft has a high moment score.
- A failed API response must never be shown as published.
- Use idempotency/deduplication keys where the platform supports them.
- DRY_RUN remains enabled by default until explicitly changed by the owner.

## 8. Editing and render constraints

Initial editor should prioritize manual trim, preview, title/caption, subtitle correction, and aspect-ratio presets:
- vertical 9:16;
- landscape 16:9;
- square 1:1.

Use existing FFmpeg only if installation and behavior are verified. No cloud GPU, paid AI, paid storage, or paid rendering provider by default.

Resource guardrails:
- low-resource mode defaults ON;
- one render job at a time;
- owner starts render;
- pause/cancel available;
- bounded file size, duration, retries and temporary storage;
- clean temporary files after verified completion;
- no continuous analysis or idle processing.

## 9. Platform plan

Prepare platform-specific drafts for:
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

Treat API publishing as capability-gated, not guaranteed. A platform can be in one of these modes: API publish, send-to-inbox/review, manual export, or unavailable. The owner must connect and authorize each destination separately. Respect platform media limits, rate limits, copyright, music rights, disclosure rules and platform policies.

Existing Growth Engine schema may need its platform enum expanded for Mastodon, Telegram, Threads and other missing destinations. Do not change enum values until the builder checks existing data, UI assumptions and publishing code. Preserve current platform values and records.

## 10. Moxie integration contract

Moxie is the sole active FlyPz AI co-host. Veya / FlyPz Sidekick Veya is retired and must not be referenced or recreated.

Proposed event payload (illustrative; not a claim about the current Moxie API):

```json
{
  "schema_version": "1",
  "source": "moxie",
  "event_id": "unique-event-id",
  "stream_session_id": "existing-session-id",
  "event_type": "clutch_moment",
  "occurred_at": "2026-11-30T20:15:00Z",
  "offset_sec": 913.4,
  "summary": "High-intensity final elimination",
  "confidence": 0.82
}
```

Requirements:
- Discover the current Moxie event mechanism before implementing an adapter.
- Use authenticated, signed, or otherwise access-controlled delivery.
- Validate schema version, timestamps and payload size.
- Deduplicate by event_id.
- Store only event metadata needed for moment discovery.
- No new Twitch listener, bot account, chat identity, OAuth token owner, or Moxie process.
- If no stable event interface exists, add a small outbound event hook to the existing Moxie runtime only after its owner/source has been verified. Do not build a parallel service.

## 11. Security and privacy

- Never expose OAuth tokens in frontend code, logs, entity records or Git.
- Store secrets only in approved server-side secret storage.
- Least-privilege scopes; document each required scope.
- Owner-only access to raw recordings and drafts.
- Sanitize Moxie metadata and avoid retaining unnecessary viewer identifiers/chat content.
- Record audit events for approvals and publication attempts.
- Support deletion/retention controls for imported media and generated derivatives.

## 12. $0-first implementation sequence

1. Read-only audit and preservation.
2. Add MomentCandidate and MomentSignal only if no equivalent exists.
3. Build review queue using existing Clip/Recording/MediaAsset.
4. Add manual live marker/clip flow via existing runtime.
5. Add owner-selected post-stream recording analysis.
6. Add manual trim/export and bounded render.
7. Create platform drafts in Growth Engine.
8. Enforce approval-version gate and dry-run publishing.
9. Add only verified free/API integrations.
10. Add performance feedback using measured metrics only.
