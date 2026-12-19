# FlyPZ.fm upload and listener request Worker

The canonical deploy source is `../flypz-radio-upload-worker.js`, selected by `cloudflare/flypz-radio-upload-wrangler.toml`. `worker.js` in this folder is kept byte-for-byte synchronized as a readable mirror; deploy from the root Wrangler configuration so the existing bindings and secrets are retained. The production Worker was updated on 2026-12-19 with standards-compliant byte-range handling, suffix-range support, HEAD metadata responses, and stricter object-key path validation.

Production Worker: `flypz-radio-upload`
Public endpoint: `https://flypz-radio-upload.dylan-hanigan1993.workers.dev`
Storage: private R2 bucket `flypz-radio` via binding `BUCKET`.

## Routes

- `GET /audio/tracks/<object-key>` — private R2 audio streaming with byte-range support.
- `POST /api/upload` — authenticated audio upload; requires `Authorization: Bearer <UPLOAD_TOKEN>`.
- `POST /api/requests` — public FlyPZ.fm listener request submission. Accepts JSON fields `name`, `discord`, `topic`, `message`, and honeypot `website`.
- `GET /api/requests` — producer inbox; requires the existing `UPLOAD_TOKEN`.
- `PATCH /api/requests/<id>` — producer status update; accepts `pending`, `approved`, `declined`, or `read`; requires the existing `UPLOAD_TOKEN`.
- `GET /api/rundown` — load the shared Producer Rundown; requires the existing `UPLOAD_TOKEN`.
- `PUT /api/rundown` — save up to 20 shared Producer Rundown cues; requires the existing `UPLOAD_TOKEN`.

## Request handling

Listener submissions are stored as JSON objects under `requests/` in R2. The public endpoint validates the allowed Pages origin, field lengths, and required content; it includes a hidden honeypot and a best-effort limit of three requests per hour per hashed network address. The raw IP is not stored. Producer review is manual; submissions are never automatically broadcast or added to the music playlist.

The private inbox page is `radio/request-inbox.html`. The player’s Producer Rundown also uses the same token for cloud sync. Both ask for the existing `UPLOAD_TOKEN` at runtime and do not save it in browser storage. Keep that token private: it also authorizes music uploads.

## Deployment safeguards

The production Worker was updated through Cloudflare's multipart script upload API with `keep_bindings: ["secret_text"]`, preserving existing `GITHUB_TOKEN` and `UPLOAD_TOKEN` secret bindings, plus the existing R2 binding. Do not deploy a replacement without retaining those bindings.
