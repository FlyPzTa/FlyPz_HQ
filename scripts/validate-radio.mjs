import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const read = (path) => readFileSync(path, "utf8");
const fail = (message) => { console.error("RADIO CHECK FAILED:", message); process.exit(1); };
function checkScript(source, label) {
  const temp = join(tmpdir(), "flypz-radio-" + label + "-" + process.pid + ".mjs");
  try {
    writeFileSync(temp, source, "utf8");
    execFileSync(process.execPath, ["--check", temp], { stdio: "pipe" });
  } catch (error) {
    fail(label + " JavaScript syntax check failed: " + (error.stderr?.toString() || error.message));
  } finally { try { unlinkSync(temp); } catch {} }
}
let tracks;
try { tracks = JSON.parse(read("radio/playlist.json")); }
catch (error) { fail("playlist.json is not valid JSON: " + error.message); }
if (!Array.isArray(tracks) || tracks.length === 0) fail("playlist must be a non-empty array");
const ids = new Set();
const mediaUrls = new Set();
for (const [index, track] of tracks.entries()) {
  if (!track || typeof track.id !== "string" || !track.id.trim()) fail("track " + (index + 1) + " has no stable id");
  if (ids.has(track.id)) fail("duplicate track id: " + track.id);
  ids.add(track.id);
  if (!track.title || !track.artist || !Number.isInteger(Number(track.duration)) || Number(track.duration) <= 0) fail("track " + (index + 1) + " has invalid metadata");
  let mediaUrl; try { mediaUrl = new URL(track.url); } catch { fail("track " + (index + 1) + " has an invalid media URL"); }
  if (mediaUrls.has(track.url)) fail("duplicate media URL: " + track.url);
  mediaUrls.add(track.url);
  const flypzWorkerAudio = mediaUrl.hostname === "flypz-radio-upload.dylan-hanigan1993.workers.dev" && /^\/audio\/tracks\/[A-Za-z0-9._-]+$/.test(mediaUrl.pathname);
  if (mediaUrl.protocol !== "https:" || !flypzWorkerAudio) fail("track " + (index + 1) + " must use the production private-R2 audio Worker URL");
  if (/bangin[\s_-]*fuzzies(?:[\s_-]*all[\s_-]*night[\s_-]*long)?/i.test(track.title + " " + track.artist)) fail("removed Bangin Fuzzies track must not return to the active catalogue");
}
const player = read("radio/full-player.html");
const audioTag = player.match(/<audio\b[^>]*>/i)?.[0] || "";
if (!audioTag.includes('preload="none"') || /\bautoplay\b/i.test(audioTag)) fail("radio must remain command-started with no autoplay or eager audio preload");
const playerMatch = player.match(/<script type="module">([\s\S]*?)<\/script>/);
if (!playerMatch) fail("canonical player module script is missing");
if (!player.includes("fetch('./playlist.json'") || player.includes("const TRACKS=[")) fail("player must load the single canonical playlist.json");
if (!player.includes("audio.onerror=")) fail("audio error recovery feedback is missing");
if (!player.includes("flypz-radio-upload\\.dylan-hanigan1993\\.workers\\.dev")) fail("player must allow verified FlyPZ Worker audio URLs");
if (!player.includes("navigator.mediaSession") || !player.includes("prefers-reduced-motion")) fail("player media controls or reduced-motion support is missing");
if (!player.includes("if(playing&&!document.hidden&&!reducedMotion.matches)eqFrame=requestAnimationFrame(drawEq)") || player.includes("spectrumData.slice(0,12).reduce")) fail("EQ must sleep while stopped and reuse one low-frequency analysis per frame");
if (!player.includes("body:not(.is-playing)::before") || !player.includes("body:not(.is-playing) .panel::before") || !player.includes("body.is-playing .panel::before")) fail("studio visual animations must pause in standby and resume only during playback");
if (!player.includes("voiceEnergy") || !player.includes("THE CROWD CHECK-IN") || !player.includes("./call-in.html")) fail("energetic DJ delivery or audience participation features are missing");
if (!player.includes("function spokenBrandText(value)") || !player.includes(".replace(/\\bFlyPzyde\\b/gi,'Flip-side')") || !player.includes(".replace(/\\bFlyPZ\\b/gi,'Flips')") || !player.includes("spokenBrandText(part.text)")) fail("spoken FlyPZ and FlyPzyde pronunciation corrections are missing");
if (!player.includes("naturalPattern=/natural|neural|online|premium|enhanced|studio|google us english/i") || !player.includes("roboticPattern=/compact|espeak|festival|robot|synthetic/i")) fail("natural DJ voice prioritization is missing");
if (player.includes("HYPE WOMAN") || !player.includes("MOXIE · FEMALE HYPE HOST") || !player.includes("DJ FLIP · MALE CO-HOST")) fail("DJ identity labels must identify Moxie as the female hype host and DJ Flip as the male co-host");
if (!player.includes("const preferred=female?moxieVoiceName:hypeVoiceName") || !player.includes("chooseVoice(part.host==='moxie')") || !player.includes("host:female?'moxie':'hype'")) fail("Moxie female and DJ Flip male voice routing is incorrect");
if (!player.includes("flypz_dj_prefs_v2") || !player.includes("TEST DJ FLIP")) fail("DJ voice preference migration or male host test is missing");
if (!player.includes("djPrefsLoaded=!!raw") || !player.includes("if(!djPrefsLoaded)audio.volume=.8") || player.includes("getItem('flypz_dj_prefs')")) fail("saved volume must use the v2 DJ preference key and tolerate unavailable local storage");
if (!player.includes("And I am DJ Flip!") || !player.includes("Your hype woman on the Flipside")) fail("DJ introductions must identify Moxie as the female hype host and DJ Flip as the male co-host");
checkScript(playerMatch[1], "player");
const addMusic = read("radio/add-track.html");
const addStart = addMusic.indexOf("<script>");
const addEnd = addMusic.indexOf("</script>", addStart);
if (addStart < 0 || addEnd < 0) fail("music helper script is missing");
const addScript = addMusic.slice(addStart + 8, addEnd);
if (!addMusic.includes("UPLOAD + ADD TO RADIO") || !addScript.includes("api/upload") || !addScript.includes("flypz_radio_worker_url")) fail("music helper direct upload workflow is missing");
if (!addMusic.includes("https://flypz-radio-upload.dylan-hanigan1993.workers.dev")) fail("production upload Worker address is not preconfigured");
if (!addScript.includes("endpoint.origin!=='https://flypz-radio-upload.dylan-hanigan1993.workers.dev'") || !addScript.includes("u.origin!=='https://flypz-radio-upload.dylan-hanigan1993.workers.dev'")) fail("uploader must never send the private upload token to an unapproved Worker origin");
if (addScript.includes("localStorage.setItem('flypz_radio_upload_token'")) fail("upload password must never be persisted in browser storage");
checkScript(addScript, "add-music");
const workerConfig = read("cloudflare/flypz-radio-upload-wrangler.toml");
if (!workerConfig.includes('name = "flypz-radio-upload"') || !workerConfig.includes('main = "flypz-radio-upload-worker.js"') || !workerConfig.includes('compatibility_date = "2026-12-18"') || !workerConfig.includes('bucket_name = "flypz-radio"')) fail("Cloudflare Worker deploy config is out of sync with production");
const worker = read("cloudflare/flypz-radio-upload-worker.js");
const workerMirror = read("cloudflare/flypz-radio-upload/worker.js");
if (workerMirror !== worker) fail("the Worker source mirror has drifted from the canonical deploy source");
if (!worker.includes('url.pathname === "/api/rundown"') || !worker.includes('request.method === "PUT"')) fail("shared Producer Rundown cloud sync is missing");
if (!worker.includes('url.pathname !== "/api/upload"') || !worker.includes('env.BUCKET.put') || !worker.includes("appendToPlaylist")) fail("secure R2 upload Worker is incomplete");
if (!worker.includes('request.method === "HEAD"') || !worker.includes('const suffixLength = Number(match[2])') || !worker.includes('key.includes(String.fromCharCode(92))')) fail("audio Worker HEAD, suffix-range or path traversal protections are missing");
if (worker.includes('url.pathname === "/api/migrate"') || worker.includes("migrateLegacyTrack") || worker.includes("/api/migrate-batch")) fail("temporary migration endpoints must remain removed from the production Worker");
if (!worker.includes("FixedLengthStream") || !worker.includes("R2 upload verification failed.") || !worker.includes("await env.BUCKET.head(key)")) fail("R2 upload integrity verification is missing");
if (!worker.includes('branch: "main"') || worker.includes('branch: "flypzmusic-radio-player"')) fail("uploads must write only to main; GitHub Actions owns the Pages mirror");
if (!worker.includes("env.UPLOAD_TOKEN") || !worker.includes("env.GITHUB_TOKEN")) fail("Worker must read upload and GitHub credentials from encrypted runtime secrets");
if (!worker.includes('!key.startsWith("tracks/")')) fail("audio route must only expose the tracks object prefix");
if (!worker.includes('const ALLOWED_ORIGINS = new Set(["https://flypzta.github.io"])')) fail("Worker browser origin allowlist changed unexpectedly");
if (/github_pat_[A-Za-z0-9_]+/.test(worker + addMusic + player)) fail("a GitHub personal access token appears hardcoded in public source");
checkScript(worker, "upload-worker");
const index = read("radio/index.html");
const mini = read("radio/stream-widget.html");
const callIn = read("radio/call-in.html");
if (!index.includes("full-player.html")) fail("main radio alias does not point to canonical player");
if (!mini.includes("full-player.html?mini=1")) fail("mini alias does not point to canonical player");
if (!callIn.includes("https://discord.gg/ywPYsjGsy")) fail("call-in page is missing the community invite");
console.log("RADIO CHECK PASSED");
console.log("Tracks:", tracks.length, "| unique IDs:", ids.size);
const base44Count = tracks.filter(track => track.url.includes("media.base44.com")).length;
const workerCount = tracks.filter(track => track.url.includes("flypz-radio-upload.dylan-hanigan1993.workers.dev/audio/")).length;
const duplicateUrls = tracks.length - new Set(tracks.map(track => track.url)).size;
console.log("Canonical player, drop uploader, secure R2 Worker, aliases and JavaScript syntax verified.");
console.log("Media locations — legacy Base44:", base44Count, "| Cloudflare Worker:", workerCount, "| repeated URLs:", duplicateUrls);
if (base44Count) console.log("MIGRATION PENDING: legacy media URLs remain; preserve these until audio files are safely copied to private R2.");
