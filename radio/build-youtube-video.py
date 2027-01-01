#!/usr/bin/env python3
"""Build a YouTube-ready FLYPZ FM compilation from the existing public radio catalogue.

By default this includes only tracks credited exactly to FlyPzTa. This avoids
repackaging community artists' music without separately confirming permissions.
Requires Python 3 and ffmpeg.
"""
import json
import os
import pathlib
import subprocess
import sys
import urllib.request

ROOT = pathlib.Path.cwd()
WORK = ROOT / "flypz-fm-youtube-build"
AUDIO = WORK / "audio"
PLAYLIST_URL = "https://raw.githubusercontent.com/FlyPzTa/FlyPz_HQ/main/radio/playlist.json"
OUT = ROOT / "FLYPZ-FM-YouTube.mp4"

def fetch(url, destination):
    req = urllib.request.Request(url, headers={"User-Agent": "FLYPZ-FM-Video-Builder/1.0"})
    with urllib.request.urlopen(req, timeout=90) as response, open(destination, "wb") as target:
        while True:
            chunk = response.read(1024 * 1024)
            if not chunk:
                break
            target.write(chunk)

def main():
    if not shutil_which("ffmpeg"):
        sys.exit("ffmpeg is required. Install it first with: sudo apt install ffmpeg")
    WORK.mkdir(exist_ok=True)
    AUDIO.mkdir(exist_ok=True)
    catalogue = WORK / "playlist.json"
    print("Reading the official FLYPZ FM playlist...")
    fetch(PLAYLIST_URL, catalogue)
    tracks = json.loads(catalogue.read_text(encoding="utf-8"))
    tracks = [t for t in tracks if str(t.get("artist", "")).strip().casefold() == "flypzta" and t.get("url", "").startswith("https://")]
    if not tracks:
        sys.exit("No tracks credited exactly to FlyPzTa were found; nothing was built.")
    print(f"Preparing {len(tracks)} FlyPzTa tracks (community-credited tracks are excluded).")
    concat = WORK / "audio-list.txt"
    entries = []
    for index, track in enumerate(tracks, 1):
        ext = ".mp3"
        path = AUDIO / f"{index:03d}{ext}"
        if not path.exists() or path.stat().st_size < 1024:
            print(f"[{index}/{len(tracks)}] Downloading: {track.get('title', 'Untitled')}")
            fetch(track["url"], path)
        entries.append("file '" + str(path.resolve()).replace("'", "'\\''") + "'")
    concat.write_text("\\n".join(entries) + "\\n", encoding="utf-8")
    font = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
    if not pathlib.Path(font).exists():
        font = "/usr/share/fonts/truetype/liberation2/LiberationSans-Bold.ttf"
    if not pathlib.Path(font).exists():
        sys.exit("A standard system font was not found. Install fonts-dejavu-core and rerun.")
    print("Rendering the 1080p FLYPZ FM video. This may take a while...")
    graph = (
        "[0:a]showwaves=s=1600x260:mode=cline:rate=30:colors=0x35e6e2[wave];"
        "[1:v][wave]overlay=(W-w)/2:520,"
        f"drawtext=fontfile='{font}':text='FLYPZ FM':fontcolor=white:fontsize=112:x=(w-text_w)/2:y=245,"
        f"drawtext=fontfile='{font}':text='ORIGINAL MUSIC  |  LIVE FROM THE FLIPSIDE':fontcolor=0x8ffbf3:fontsize= thirty:x=(w-text_w)/2:y=390,"
        f"drawtext=fontfile='{font}':text='FLYPZTA':fontcolor=0xff5575:fontsize=34:x=(w-text_w)/2:y=860"
    ).replace("fontsize= thirty", "fontsize=30")
    cmd = [
        "ffmpeg", "-hide_banner", "-y",
        "-f", "concat", "-safe", "0", "-i", str(concat),
        "-f", "lavfi", "-i", "color=c=0x05070d:s=1920x1080:r=30",
        "-filter_complex", graph,
        "-map", "[v]", "-map", "0:a", "-shortest",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
        "-movflags", "+faststart", str(OUT)
    ]
    subprocess.run(cmd, check=True)
    print(f"\\nDONE: {OUT}")
    print("Upload this MP4 to YouTube as Public or Unlisted, then use its link with FlaviBot.")
    print("Only use music you own or have permission to distribute on YouTube.")

def shutil_which(name):
    import shutil
    return shutil.which(name)

if __name__ == "__main__":
    main()
