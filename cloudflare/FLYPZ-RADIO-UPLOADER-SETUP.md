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

The canonical `radio/playlist.json` contains 63 active tracks. A live R2 inventory audit confirmed that every active playlist URL maps to an existing object in the private `flypz-radio` bucket: 63 of 63 matched, with no missing audio objects. The active catalogue accounts for approximately 388 MB of audio. The obsolete Bangin Fuzzies object was confirmed as an unreferenced `track-004` object, deleted from R2, and verified absent afterward. All other active tracks were preserved.

The active catalogue contains no legacy Base44 media URLs. This verifies object existence and catalogue mapping; a browser playback/range-request smoke test is still required to verify the public Worker delivery path end to end.

## Daily use

1. Drop an audio file onto [Add Music](https://flypzta.github.io/FlyPz_HQ/radio/add-track.html).
2. Edit the suggested title, artist, and detected duration as needed.
3. Press **UPLOAD + ADD TO RADIO**.

The Worker stores the audio in the private R2 bucket and appends it only to the canonical `radio/playlist.json` on `main`. GitHub Actions validates that commit and publishes the radio directory to the Pages branch. This leaves one writer for the published mirror and avoids competing direct branch updates. Existing songs are preserved.

## Security

- R2 stays private; public playback is streamed through the Worker GET route.
- Only the Worker holds the GitHub token. The browser receives only the upload password.
- The upload password stays in the open page while you add multiple songs, but is not saved in browser storage.
- Keep the upload password private. Anyone who has it can add tracks to the station.
- Upload only music you own or are licensed to broadcast.
- Maximum upload size is 100 MB per file.
