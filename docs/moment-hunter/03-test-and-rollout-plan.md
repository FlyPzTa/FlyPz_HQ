# FLYPZ MOMENT HUNTER — Test & Rollout Plan

Status: Prepared for implementation. No tests have been run against a new Moment Hunter feature because it has not been built.

## Test principles

- Test in a non-production or isolated environment first.
- Never use real public publishing as a test.
- Keep DRY_RUN enabled.
- Use synthetic sample events/media for unit and workflow tests.
- Verify existing FlyPz Studio and Growth Engine behavior before and after each additive change.
- Record evidence, not just a green checkmark. Separate PASS, FAIL, BLOCKED and NOT TESTED.

## A. Preservation / regression tests

1. Existing Studio pages load and existing navigation works.
2. Existing BroadcastSession create/read/update behavior is unchanged.
3. Existing Recording and Clip workflows remain intact.
4. Existing MediaAsset library remains intact.
5. Existing ProductionProvider and StudioConfig settings remain intact.
6. Existing diagnostic history remains readable.
7. Existing Growth Engine ContentDraft, ContentApproval, PublishingAccount, PublishingJob, PublishedPost and CampaignAnalytics records remain intact.
8. Existing Discord publishing workflow remains functional in dry-run/test mode.
9. No existing entity data is bulk rewritten or deleted.
10. No new process, listener, worker, or OAuth owner appears in the runtime inventory.

## B. Moment data tests

1. Create a candidate with a valid source and timestamps.
2. Reject invalid negative offsets, end-before-start, and out-of-range timestamps.
3. Verify references to BroadcastSession, Recording, Clip and MediaAsset resolve correctly.
4. Verify score is bounded 0–100.
5. Verify each score reason is supported by recorded signals.
6. Verify duplicate source/event IDs are deduplicated.
7. Verify candidates can be reviewed, rejected, archived and restored/saved-for-later as designed.
8. Verify owner-only access and cross-user isolation.
9. Verify deleting a candidate does not delete the source recording or original clip.

## C. Moxie integration tests

1. Confirm the existing Moxie runtime and its current event mechanism before integration.
2. A valid authenticated Moxie marker is accepted.
3. An invalid signature/unauthorized request is rejected.
4. Duplicate event_id is idempotent.
5. Unsupported schema_version is rejected or safely quarantined.
6. Oversized or malformed payload is rejected.
7. Timestamps and stream-session references are validated.
8. Event ingestion does not open a Twitch chat connection.
9. Event ingestion does not create a bot account, OAuth token owner or background process.
10. No Veya identity or legacy adapter is present.

## D. Live and post-stream capture tests

1. Manual marker can be created while a stream session is active.
2. Manual clip action uses only a verified existing clip path.
3. If Twitch credentials are missing, the UI clearly reports blocked and offers manual alternatives.
4. Owner-selected recording import works for an allowed test file.
5. Unselected local recordings are not scanned or uploaded.
6. Only one analysis job runs at a time.
7. Cancel/pause stops work safely.
8. Interrupted jobs can be resumed or safely retried without duplicate candidates.
9. No idle or continuous processing occurs.

## E. Resource tests

1. Low-resource mode defaults ON.
2. One render/analysis job maximum initially.
3. File size, duration, memory and execution-time limits are enforced.
4. Temporary files are cleaned after success, failure and cancellation.
5. Retry cap is enforced.
6. No paid API, cloud GPU, paid storage or paid AI provider is called by default.
7. Chromebook resource usage is measured before enabling local FFmpeg automation.

## F. Approval and publishing tests

1. A candidate can create a draft in the existing Growth Engine.
2. Draft links back to the source MomentCandidate and selected media.
3. Approval snapshot captures exact platform, destination, content version and media version.
4. Editing caption invalidates approval.
5. Replacing media invalidates approval.
6. Changing platform/destination invalidates approval.
7. A stale approval cannot create a publish job.
8. A draft without approval is blocked.
9. DRY_RUN creates no public post.
10. Failed or ambiguous platform response is not marked published.
11. Published state requires a verifiable platform response/ID or a clearly marked manual confirmation.
12. Each platform approval is independent.
13. Duplicate publish attempts are blocked/idempotent where supported.
14. A publish attempt is auditable.

## G. Platform capability tests

For each platform independently:
- connector/account is actually connected;
- granted scopes are sufficient;
- destination is verified;
- media dimensions, duration, codec and file-size limits are checked;
- text limits and required metadata are checked;
- rate limits and policy restrictions are handled;
- API-publish vs inbox-review vs manual-export mode is shown accurately.

Never mark a platform as connected based only on a schema enum or a draft record.

## H. Rollout gates

### Gate 0 — Audit complete
- Backend routes and storage behavior inspected.
- Moxie event interface and Twitch ownership confirmed.
- Chromebook resource baseline known.
- Backup/rollback path documented.

### Gate 1 — Read-only UI
- Moment Vault can display synthetic/example candidates.
- No runtime integration or media processing yet.
- Existing Studio regression tests pass.

### Gate 2 — Manual workflows
- Owner can create manual markers and import one selected recording.
- No automatic scanning.
- Owner review works.

### Gate 3 — Moxie markers
- Only after contract and authentication are verified.
- Event ingestion tests pass.
- No duplicate Twitch runtime.

### Gate 4 — Editing/export
- Manual editing and one-at-a-time render pass resource tests.
- No public posting.

### Gate 5 — Growth Engine handoff
- Draft creation and approval-version enforcement pass in dry-run.
- Existing Growth Engine records/workflows remain intact.

### Gate 6 — Platform publishing
- Enable one platform at a time only after explicit owner authorization and successful dry-run.
- Require explicit owner approval for every content version/platform/destination.
- Never enable global auto-publish.

## Release report format

For each gate, report:
- What changed;
- exact files/entities/functions touched;
- tests run and evidence;
- PASS / FAIL / BLOCKED / NOT TESTED;
- resource impact;
- rollback procedure;
- remaining risks;
- explicit confirmation that no public post occurred.
