# FlyPZ.fm direct music uploader

This Worker keeps the R2 bucket private while serving audio through the Worker and adding each upload to the single canonical GitHub playlist.

## One-time setup

1. In Cloudflare, open **Workers & Pages** and create a Worker named `flypz-radio-upload`.
2. Open `cloudflare/flypz-radio-upload-worker.js` in this repository, copy the entire file, paste it into the Worker editor, and deploy.
3. Open the Worker **Settings → Bindings** and add an R2 bucket binding:
   - Variable name: `BUCKET`
   - Bucket: `flypz-radio`
4. Create a GitHub fine-grained token: GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token. Select only repository `FlyPzTa/FlyPz_HQ` and grant **Contents: Read and write**. No other repository permissions are needed. Give it an expiration date and copy it.
5. In the Cloudflare Worker **Settings → Variables and Secrets**, add these as secrets:
   - `UPLOAD_TOKEN`: a long random password (at least 32 characters). This is the upload password you will enter on the Add Music page.
   - `GITHUB_TOKEN`: the fine-grained GitHub token. It stays in Cloudflare and must never be pasted into the radio page.
6. Deploy the Worker again. Its URL will look like `https://flypz-radio-upload.<your-account>.workers.dev`.
7. Open the FlyPZ.fm Add Music page. The production Worker address is prefilled; enter the `UPLOAD_TOKEN` password and save the Worker address on this device if desired.

## Current library status

The canonical `radio/playlist.json` currently contains 63 tracks. All 63 entries have stable, unique IDs and unique HTTPS audio URLs routed through the production Worker at `/audio/tracks/...`; no legacy Base44 media URLs remain in the catalogue. The previously requested removal is reflected in the current playlist.

The catalogue and published Pages mirror have matching playlist content. This verifies the playlist references and branch synchronization, but it does not by itself prove that every underlying R2 object can be streamed. Preserve the audio objects and verify playback before any storage cleanup.

## Daily use

1. Drop an audio file onto [Add Music](https://flypzta.github.io/FlyPz_HQ/radio/add-track.html).
2. Edit the suggested title, artist, and detected duration as needed.
3. Press **UPLOAD + ADD TO RADIO**.

The Worker stores the audio in the private R2 bucket, appends it to the canonical `radio/playlist.json` on `main`, then syncs the same playlist to the Pages publishing branch. The GitHub integrity check runs on `main`, and the Pages deployment publishes the new song. Existing songs are preserved.

## Security

- R2 stays private; public playback is streamed through the Worker GET route.
- Only the Worker holds the GitHub token. The browser receives only the upload password.
- The upload password stays in the open page while you add multiple songs, but is not saved in browser storage.
- Keep the upload password private. Anyone who has it can add tracks to the station.
- Upload only music you own or are licensed to broadcast.
- Maximum upload size is 100 MB per file.
