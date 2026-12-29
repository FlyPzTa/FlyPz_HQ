# FLYPZ.fm Community Music

## Viewer flow
1. A viewer opens `radio/community.html`.
2. They build a music brief, create a song on Treblo or another service they are authorized to use, and download the finished audio.
3. They submit the file, creator name, title, and broadcast permission. Cloudflare Turnstile protects the public submission endpoint.
4. The Worker stores the audio and metadata under `community-pending/` in R2. Pending tracks are not public and are not in the radio playlist.
5. The owner opens `radio/community-admin.html`, enters the existing private `UPLOAD_TOKEN`, and approves or declines.
6. Approval copies the audio into `tracks/`, appends it to `radio/playlist.json`, and the existing GitHub Pages publishing workflow updates the player. Decline deletes the pending audio.
7. While the player tab is visible, FLYPZ.fm refreshes the playlist every 60 seconds. The producer can choose the `COMMUNITY` filter and play approved viewer tracks through the same player tab captured by Lightstream.

## Security and launch gate

The community front end and Worker source are committed to GitHub. The live Worker still needs the updated source deployed before the new community endpoints exist. The Turnstile widget has been created, but the production Worker secret binding must also be added before submissions can open.
- Turnstile widget: FLYPZ.fm Community Song Submissions
- Hostname: `flypzta.github.io`
- Mode: Managed
- Site key: `0x4AAAAAAHHqKYY-1VQXt3Lf`
- Worker secret required: `TURNSTILE_SECRET` (must be configured as a Cloudflare Worker secret; never place it in GitHub or browser code).
- Deployment checklist: deploy `cloudflare/flypz-radio-upload-worker.js` to the existing `flypz-radio-upload` Worker while preserving `BUCKET`, `GITHUB_TOKEN`, and `UPLOAD_TOKEN`; add the Turnstile widget's secret as `TURNSTILE_SECRET`; then confirm `GET /api/community/status` returns `ready: true`.
- Public uploads are capped at 20 MB, limited to two per IP per hour, and require server-side Turnstile verification.
- Uploads are private until producer approval. The review endpoint requires the existing `UPLOAD_TOKEN`.
- The public endpoint fails closed while `TURNSTILE_SECRET` is absent. This is intentional; do not remove the check or use a public test secret in production.

## Treblo integration boundary
FLYPZ.fm provides prompt building, the creation handoff, audio submission, moderation, and station publishing. Treblo generation itself remains on Treblo's website unless Treblo expressly authorizes another integration method. No browser scraping, private endpoint calls, website automation, or paid API calls are used.

## Free-only note
Turnstile is on Cloudflare's Free plan. The workflow uses the existing R2 bucket, Worker and GitHub playlist. Storage and Worker free-tier quotas still apply; monitor them before opening submissions widely.
