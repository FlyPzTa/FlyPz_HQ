# Add music to FlyPZ.fm

## The new drop-and-add workflow

The official uploader is [Add Music](https://flypzta.github.io/FlyPz_HQ/radio/add-track.html).

Once the one-time Cloudflare connection is configured:

Before uploading, use **TEST LIVE CONNECTION** on the Add Music page. It checks that the live Worker can reach the official GitHub playlist, read a sample track from private R2 storage, and see the upload-auth secret. It never displays or saves either private secret.

1. Drop an audio file onto the page (MP3 recommended; up to 100 MB).
2. The filename becomes the suggested title, and the audio duration is detected.
3. Edit the title, artist, or duration however you want.
4. Press **UPLOAD + ADD TO RADIO**.

That is it. The secure Worker stores the audio in the private `flypz-radio` R2 bucket and adds a new entry to the one official `radio/playlist.json` catalogue on `main`. Existing songs are preserved. The GitHub validation and Pages publishing workflows then run automatically.

## One-time setup

Follow [the Cloudflare uploader setup guide](../cloudflare/FLYPZ-RADIO-UPLOADER-SETUP.md). This is required once because a public radio page must never contain Cloudflare storage credentials or a GitHub write token.

The Worker uses:
- A private R2 bucket binding named `BUCKET` pointing to `flypz-radio`.
- A Cloudflare Worker secret named `UPLOAD_TOKEN` (the password entered into the uploader).
- A Cloudflare Worker secret named `GITHUB_TOKEN` with Contents read/write permission only for `FlyPzTa/FlyPz_HQ`.

R2 remains private. The Worker serves the audio through its own HTTPS `/audio/tracks/...` route, so the bucket does not need its public development URL enabled.

## Safety

- Only upload music you own or have permission to stream.
- The uploader rejects files over 100 MB.
- If GitHub cannot save the playlist update, the Worker deletes the just-uploaded R2 object and reports the error.
- The player catalogue remains `radio/playlist.json`. Do not create a second playlist or manually duplicate tracks.
