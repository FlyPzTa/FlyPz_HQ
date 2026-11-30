# FLYPZ MOMENT HUNTER — Existing System Audit

Audit date: 2026-11-30  
Status: Read-only discovery; no application or runtime changes made.

## Executive recommendation

Build Moment Hunter as an extension of the existing FlyPz media and publishing ecosystem, not as a new Twitch bot or a parallel content platform.

- Use **FlyPz Studio** as the media/capture/discovery home.
- Reuse **FlyPz Growth Engine** for content drafts, approval records, publishing accounts/jobs, published-post records, and analytics.
- Integrate with **Moxie**, the sole active FlyPz AI Twitch co-host, through an event contract. Do not create a second Twitch listener, OAuth owner, bot identity, or co-host runtime.
- Preserve existing services and workflows. Do not remove or rename unrelated systems.

## Verified Base44 applications

### FlyPz Studio

App ID: `6b04103051d7b66918f4145d`

The following entity schemas exist:

| Entity | Existing purpose / relevant fields |
|---|---|
| `BroadcastSession` | Stream title/category, provider, engine session ID, start/end, live/ended/failed/aborted status, stream health metrics |
| `Clip` | Title, capturing/finalized/failed status, capture time, duration, file URI/path, verification, source recording |
| `Recording` | Recording/finalizing/finalized/failed/interrupted status, local/cloud storage kind, times, duration, file URI, provider |
| `MediaAsset` | Existing media library for video, image, audio, overlay, branding, document assets |
| `TwitchAccount` | Twitch user/login identity, scopes, token fields, expiry, connected/expired/revoked status |
| `ProductionProvider` | Provider registry; kinds include `lightstream`, `flypz_engine`, and `sidekick_mega`; includes status, active flag, capabilities |
| `StudioConfig` | Includes `low_resource_mode` |
| `DiagnosticRun` | Existing diagnostic history |

Observed records:
- No `BroadcastSession`, `Clip`, `Recording`, or `MediaAsset` records were returned in the audited queries.
- Two `ProductionProvider` records exist: FlyPz Engine (first-party, marked active but status unconfigured) and Lightstream (transition, inactive and unconfigured).
- Four diagnostic records exist. Database read passed; production-provider reachability, Twitch account authorization, and Twitch application credentials were marked blocked.
- The Studio Twitch connector was reported disconnected in the connector catalog.
- These results do not prove that the local Chromebook runtime or Moxie runtime is absent. Those environments were not accessible in this audit.

### FlyPz Growth Engine

App ID: `6b0aa01faf3e73a47cb39285`

The following entity schemas already exist and should be reused rather than duplicated:

| Entity | Reuse for Moment Hunter |
|---|---|
| `ContentDraft` | Platform-specific caption/title/body/video metadata, media references, content version and state |
| `ContentApproval` | Versioned approval snapshot and owner decision |
| `PublishingAccount` | Per-platform destination and connection status |
| `PublishingJob` | Per-platform publish attempt, checks, result/error |
| `PublishedPost` | Confirmed/unconfirmed/manual publication record |
| `CampaignAnalytics` | Measured/manual/estimated campaign metrics |

Observed records:
- One Discord publishing account exists with connector type `discord_webhook` and status connected.
- Existing drafts/approvals/jobs include test or campaign content. One Discord post is recorded as published/confirmed; another job is blocked. Do not treat these sample records as Moment Hunter content.
- The Growth Engine connector catalog reported Twitch, YouTube, TikTok, Instagram, Facebook Pages and X as disconnected. Do not assume platform authorization exists.

## GitHub repository

Repository: https://github.com/FlyPzTa/FlyPz_HQ

The previously inspected frontend bundle references an existing clip workflow and API routes:
- `GET /api/clips`
- `POST /api/clips/upload`
- `PATCH /api/clips/{id}`
- `DELETE /api/clips/{id}`
- `POST /api/clips/{id}/finish`
- `POST /api/clips/{id}/logo`

The frontend contains Captured / Needs Review / Editor / Ready to Post / Publishing / Posted concepts, trim/aspect-ratio controls, and a finalization queue. The frontend alone does **not** prove that these backend endpoints are deployed, operational, or safe to extend. Verify backend implementation and current production behavior before wiring new workflows to them.

A preparation branch was created:
`project/moment-hunter-prebuild-2026-11-29`

No files were changed on the default branch.

## Identity and runtime guardrails

- **Moxie is the sole active FlyPz AI co-host.**
- Veya / FlyPz Sidekick Veya is retired. Do not restore, reference as an active identity, create adapters for, or depend on Veya.
- Existing Moxie/Twitch runtime remains authoritative.
- Do not create another Twitch chat listener, Twitch bot account, OAuth token owner, chat client, or always-on worker.
- Moxie should emit structured event markers to Moment Hunter using an agreed integration contract. Moment Hunter consumes those markers; it does not independently monitor Twitch chat.
- Reuse the existing Twitch account/runtime only after verifying its current owner, scopes, token handling and health. Never copy secrets into app records or source files.

## Not inspected / not verified

- Chromebook/Crostini filesystem, OBS recordings, local FFmpeg installation, local resource headroom, and current Moxie process state.
- Private backend source for the clip routes and render/finalization workers.
- Whether the active Moxie runtime already has a stable event API or webhook.
- Whether any Twitch credentials are present outside the Base44 Studio connector.
- Production deployment status and end-to-end behavior of the existing Growth Engine publishing workflow.

## Safe next steps

1. Inspect the backend implementations and deployment status of the existing clip routes before reuse.
2. Verify Moxie's actual event interface and its single Twitch runtime ownership.
3. Verify the existing recording/clip storage locations and available CPU/RAM before enabling any processing.
4. Add only the minimum new Moment Hunter discovery entities to FlyPz Studio.
5. Link approved Moment Hunter assets to existing Growth Engine drafts and approvals.
6. Keep all publishing in dry-run until the owner explicitly approves each platform-specific draft.
