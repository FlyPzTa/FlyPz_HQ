# FlyPZ.fm direct music uploader

This Worker keeps the R2 bucket private while serving audio through the Worker and securely adding each upload to the single canonical playlist in GitHub.

## One-time Cloudflare setup

1. In Cloudflare, open Workers & Pages and create a Worker named `flypz-radio-upload`.
2. Paste the contents of `flypz-radio-upload-worker.js` into its editor and deploy.
3. Open the Worker Settings → Bindings and add an R2 bucket binding:
   - Variable name: `BUCKET`
   - Bucket: `flypz-radio`
4. Add Worker secrets:
   - `UPLOAD_TOKEN`: create a long random password (at least 32 characters). This is the upload password you enter in the music uploader.
   - `GITHUB_TOKEN`: a GitHub fine-grained token limited to repository `FlyPzTa/FlyPz_HQ`, with Contents read/write permission. Do not paste this token into the radio page.
5. Deploy the Worker again. Its URL should look like `https://flypz-radio-upload.<your-account>.workers.dev`.
6. Open the FlyPZ.fm Add Music page, paste that Worker URL and the upload password, then save the Worker connection on that device.

After setup, drag an audio file onto the page, edit its title / artist / duration, and press **UPLOAD + ADD TO RADIO**. The Worker stores the audio in the private R2 bucket, commits the new entry to `radio/playlist.json` on `main`, then syncs that same catalogue entry to the Pages publishing branch. It rolls back the uploaded object if the canonical main playlist update fails. The existing catalogue is preserved. The normal GitHub Actions workflow then validates and publishes the updated radio.

## Security

- R2 remains private; public playback is streamed through the Worker GET route.
- Only the Worker holds the GitHub token. The browser receives only the upload password. The password remains in the open page while you add multiple songs, but is not saved in browser storage.
- Keep the upload password private. Anyone who has it can add tracks to the station.
- Upload only audio you own or are licensed to broadcast.
- Maximum upload size is 100 MB per file.
