# FlyPZ.fm Radio — source of truth

This folder is the published FlyPZ.fm radio surface in the `FlyPzTa/FlyPz_HQ` GitHub Pages project.

## Canonical files

- `full-player.html` — the **only canonical player application**. All player UI, DJ behavior, mini mode, broadcast mode and call-in entry point live here.
- `playlist.json` — the **only canonical track catalogue**. Each track has a stable `id` used by Favorites. Add, edit or remove tracks here; do not maintain a second playlist in HTML. The player validates required metadata and media URL origin before enabling playback.
- `call-in.html` — the Discord listener-line landing page and caller instructions. The live host still admits callers and routes Discord voice audio into the broadcast. Suggested voice-room name: `🎙️ THE FLIPSIDE — ON AIR`; this is a recommended name, not a claim that the channel has already been created.

## Compatibility URLs (not separate apps)

- `index.html` redirects to `full-player.html`.
- `stream-widget.html` redirects to `full-player.html?mini=1`.

Do not copy the player into aliases or create a second radio runtime. Update `full-player.html` and `playlist.json` only. Keep the Base44 FlyPZ.fm app as a legacy/companion surface until it is deliberately migrated; it is not the source of truth for this GitHub Pages radio runtime.

## Listener call-in

Call-ins use the FlyPzTa Discord server. Joining the server does not automatically put a caller on-air: the host must admit the caller in Discord and include Discord voice audio in the broadcast mix. This is a Discord voice call-in, not a PSTN telephone line.
