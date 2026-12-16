# Add music to FlyPZ.fm

The live radio reads its entire catalogue from `radio/playlist.json`. Do not add a second hardcoded playlist to `full-player.html`.

## Recommended no-Base44-credit route: Cloudflare R2

The existing `flypz-radio` R2 bucket is the intended long-term home for new music. It was previously configured as private, so new tracks cannot stream publicly from it until public delivery is deliberately enabled.

1. Open Cloudflare Dashboard → R2 → `flypz-radio` → Objects.
2. Upload an MP3 (MP3 is the safest compatibility choice).
3. To get a public streaming URL, open Settings → Public Development URL → Enable, then confirm the public-access warning. This exposes objects in this bucket to anyone with their URL. Only put music here that is intended for public streaming.
4. Copy the object's public URL and test it in a new browser tab. It should play or download without signing in.
5. Add one track object to `radio/playlist.json` using the format below, then commit the change to the repository's `main` branch.
6. Wait for the radio integrity workflow to pass and the Pages publishing branch to finish deploying. Refresh FlyPZ.fm; the new track should appear.

**Production note:** Cloudflare says the managed `r2.dev` URL is rate-limited and intended for development/testing. For a public radio service, connect a custom domain to R2 (for example, an audio subdomain you control) before relying on it for production traffic. See the official [R2 public bucket guide](https://developers.cloudflare.com/r2/buckets/public-buckets/).

## Track entry format

Append each generated object to the JSON array. Keep every existing track. The guided [`add-track.html`](./add-track.html) helper reads the current catalogue and assigns the next stable ID automatically (currently `track-064`). It advances the ID when you build another different entry in the same session, and prevents an accidental duplicate build of the exact same entry.

```json
{
  "id": "track-064",
  "title": "Your Track Title",
  "artist": "Your Artist Name",
  "duration": 183,
  "url": "https://YOUR-PUBLIC-AUDIO-URL/your-track.mp3"
}
```

- `id`: unique, permanent ID. Never reuse an existing ID.
- `title`: the title displayed in the player.
- `artist`: artist or project name.
- `duration`: track length in whole seconds (not minutes).
- `url`: direct HTTPS URL to the public audio file, not a webpage or a private/signed URL that expires.

## Safe checklist

- Keep the original catalogue backed up in Git history; do not replace the whole file with only the new song.
- Test the URL in a private/incognito window before adding it.
- Use music you own or have permission to broadcast.
- Do not upload private recordings, unreleased collaborations, or sensitive audio to a public bucket.
- The player currently accepts the existing Base44 public-media URLs and Cloudflare's public `.r2.dev` object URLs. A custom R2 domain will be added to the allowlist when that domain is actually configured.
- If a track fails, remove only that new entry or correct its URL; the other tracks remain untouched.
