import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const read = (path) => readFileSync(path, "utf8");
const fail = (message) => { console.error("RADIO CHECK FAILED:", message); process.exit(1); };

let tracks;
try { tracks = JSON.parse(read("radio/playlist.json")); }
catch (error) { fail("playlist.json is not valid JSON: " + error.message); }

if (!Array.isArray(tracks) || tracks.length === 0) fail("playlist must be a non-empty array");
const ids = new Set();
for (const [index, track] of tracks.entries()) {
  if (!track || typeof track.id !== "string" || !track.id.trim()) fail("track " + (index + 1) + " has no stable id");
  if (ids.has(track.id)) fail("duplicate track id: " + track.id);
  ids.add(track.id);
  if (!track.title || !track.artist || !Number.isFinite(Number(track.duration)) || Number(track.duration) <= 0) fail("track " + (index + 1) + " has invalid metadata");
  let mediaUrl; try { mediaUrl = new URL(track.url); } catch { fail("track " + (index + 1) + " has an invalid media URL"); }
  const base44Media = mediaUrl.hostname === "media.base44.com" && mediaUrl.pathname.startsWith("/files/public/6b116ce826f34796764ed020/");
  const cloudflareR2 = mediaUrl.protocol === "https:" && /^[a-z0-9-]+\.r2\.dev$/i.test(mediaUrl.hostname);
  if (mediaUrl.protocol !== "https:" || (!base44Media && !cloudflareR2)) fail("track " + (index + 1) + " has an unexpected media URL");
}

const player = read("radio/full-player.html");
const scriptMatch = player.match(/<script type="module">([\s\S]*?)<\/script>/);
if (!scriptMatch) fail("canonical player module script is missing");
if (!player.includes("fetch('./playlist.json'") || player.includes("const TRACKS=[")) fail("player must load the single canonical playlist.json");
if (!player.includes("audio.onerror=")) fail("audio error recovery feedback is missing");

const tempFile = join(tmpdir(), "flypz-radio-player-check-" + process.pid + ".mjs");
try {
  writeFileSync(tempFile, scriptMatch[1], "utf8");
  execFileSync(process.execPath, ["--check", tempFile], { stdio: "pipe" });
} catch (error) {
  fail("player JavaScript syntax check failed: " + (error.stderr?.toString() || error.message));
} finally {
  try { unlinkSync(tempFile); } catch {}
}

const addMusic = read("radio/add-track.html");
const addMusicStart = addMusic.indexOf("<script>");
const addMusicEnd = addMusic.indexOf("</script>", addMusicStart);
if (addMusicStart < 0 || addMusicEnd < 0) fail("music helper script is missing");
const addMusicScript = addMusic.slice(addMusicStart + 8, addMusicEnd);
if (!addMusic.includes("./playlist.json")) fail("music helper must read the canonical playlist");
if (!addMusicScript.includes(String.raw`track-(\d+)`)) fail("music helper track ID generation pattern is missing");
if (!addMusicScript.includes(String.raw`\.r2\.dev`)) fail("music helper public R2 URL validation is missing");
const addMusicTemp = join(tmpdir(), "flypz-radio-add-music-check-" + process.pid + ".mjs");
try {
  writeFileSync(addMusicTemp, addMusicScript, "utf8");
  execFileSync(process.execPath, ["--check", addMusicTemp], { stdio: "pipe" });
} catch (error) {
  fail("music helper JavaScript syntax check failed: " + (error.stderr?.toString() || error.message));
} finally {
  try { unlinkSync(addMusicTemp); } catch {}
}

const addTrack = read("radio/add-track.html");
const helperScript = addTrack.match(/<script>([\\s\\S]*?)<\\/script>/);
if (!helperScript) fail("add-track helper script is missing");
if (!addTrack.includes("lastBuiltKey") || !addTrack.includes("next available ID")) fail("add-track helper must protect unique IDs across a multi-track session");
if (!addTrack.includes("OPEN OFFICIAL PLAYLIST EDITOR")) fail("add-track helper is missing the official playlist editor link");
const helperTemp = join(tmpdir(), "flypz-radio-helper-check-" + process.pid + ".mjs");
try {
  writeFileSync(helperTemp, helperScript[1], "utf8");
  execFileSync(process.execPath, ["--check", helperTemp], { stdio: "pipe" });
} catch (error) {
  fail("add-track helper JavaScript syntax check failed: " + (error.stderr?.toString() || error.message));
} finally {
  try { unlinkSync(helperTemp); } catch {}
}
if (!player.includes("THE PRODUCER BOOTH") || !player.includes("initProducerBooth")) fail("live Producer Booth controls are missing");

const index = read("radio/index.html");
const mini = read("radio/stream-widget.html");
const callIn = read("radio/call-in.html");
if (!index.includes("full-player.html")) fail("main radio alias does not point to canonical player");
if (!mini.includes("full-player.html?mini=1")) fail("mini alias does not point to canonical player");
if (!callIn.includes("https://discord.gg/ywPYsjGsy")) fail("call-in page is missing the community invite");

console.log("RADIO CHECK PASSED");
console.log("Tracks:", tracks.length, "| unique IDs:", ids.size);
console.log("Canonical player, playlist, aliases, call-in link and JavaScript syntax verified.");
