# FlyPZ.fm Radio — source of truth

This folder is the published FlyPZ.fm radio surface in the `FlyPzTa/FlyPz_HQ` GitHub Pages project.

## Canonical files

- `full-player.html` — the **only canonical player application**. All player UI, DJ behavior, mini mode and broadcast mode live here.
- `playlist.json` — the **only canonical track catalogue**. Each track has a stable `id` used by Favorites. Add, edit or remove tracks here; do not maintain a second playlist in HTML. The player validates required metadata and media URL origin before enabling playback. Favorites and DJ voice / volume settings are stored locally in each listener's browser.
- `call-in.html` — the Discord listener-line landing page and caller instructions. The live host still admits callers and routes Discord voice audio into the broadcast. Suggested voice-room name: `🎙️ THE FLIPSIDE — ON AIR`; this is a recommended name, not a claim that the channel has already been created.

## On-air controls

The player includes Moxie and Hype Woman voice controls, a synthesized effects deck, and a Producer Booth for manually firing a show segment, station ID, or current-track introduction. Scheduled segments continue independently. Voice quality depends on the browser's installed speech voices.

## Compatibility URLs (not separate apps)

- `index.html` redirects to `full-player.html`.
- `stream-widget.html` redirects to `full-player.html?mini=1`.

Do not copy the player into aliases or create a second radio runtime. Update `full-player.html` and `playlist.json` only. Keep the Base44 FlyPZ.fm app as a legacy/companion surface until it is deliberately migrated; it is not the source of truth for this GitHub Pages radio runtime.

## Listener call-in

Call-ins use the FlyPzTa Discord server. Joining the server does not automatically put a caller on-air: the host must admit the caller in Discord and include Discord voice audio in the broadcast mix. This is a Discord voice call-in, not a PSTN telephone line.

## Adding tracks

Use [`add-track.html`](./add-track.html) for the guided track-entry builder and [`ADD-MUSIC.md`](./ADD-MUSIC.md) for the full upload workflow. The canonical catalogue is `playlist.json`; new public audio URLs are validated before deployment.

## Lightstream host audio routing

For a live show, capture the FlyPZ.fm player tab in Lightstream Studio with **Add Layer → Screenshare → Share Audio** so music and on-player DJ speech reach the broadcast. Capture Discord from a separate Chrome or Edge tab as a second Screenshare audio source if the project permits it. Confirm both sources in the Audio Mixer. The visual layers can be hidden while retaining their audio. Add the host microphone separately with **Add Layer → Audio Source** and balance all three sources. If separate tab captures are not possible, Entire Screen with Share Audio is a fallback, but it includes all computer audio; close unrelated apps and disable notifications first. Test privately before broadcasting.

Official references: [Lightstream screenshare guide](https://support.golightstream.com/hc/en-us/articles/39312035373849-How-do-I-share-my-screen) and [microphone guide](https://support.golightstream.com/hc/en-us/articles/28851663569561-How-do-I-add-my-microphone).
