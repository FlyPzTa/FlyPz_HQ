const ALLOWED_ORIGINS = new Set(["https://flypzta.github.io"]);
const MAX_BYTES = 100 * 1024 * 1024;
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });
function cors(request) {
  const origin = request.headers.get("Origin") || "";
  const allowed = ALLOWED_ORIGINS.has(origin) ? origin : "https://flypzta.github.io";
  return { "access-control-allow-origin": allowed, "access-control-allow-methods": "GET,HEAD,POST,PATCH,PUT,OPTIONS", "access-control-allow-headers": "Content-Type,Authorization,Range", "access-control-expose-headers": "Content-Length,Content-Range,Accept-Ranges", "vary": "Origin" };
}
async function requestRateAllowed(request, env, prefix = "request-limits", maxCount = 3) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip));
  const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
  const key = prefix + "/" + hash + ".json";
  const hour = Math.floor(Date.now() / 3600000);
  const prior = await env.BUCKET.get(key);
  let record = { hour, count: 0 };
  if (prior) { try { const parsed = await prior.json(); if (parsed.hour === hour) record = parsed; } catch {} }
  if (record.count >= maxCount) return false;
  record.count++;
  await env.BUCKET.put(key, JSON.stringify(record), { httpMetadata: { contentType: "application/json" } });
  return true;
}
function cleanRequestText(value, max) {
  return String(value || "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}
async function handleListenerRequest(request, env, url, headers) {
  const auth = request.headers.get("Authorization") || "";
  const isAdmin = !!env.UPLOAD_TOKEN && auth === "Bearer " + env.UPLOAD_TOKEN;
  if (request.method === "POST" && url.pathname === "/api/requests") {
    if (!ALLOWED_ORIGINS.has(request.headers.get("Origin") || "")) return json({ error: "Requests must come from the FlyPZ.fm listener page." }, 403, headers);
    if (!request.headers.get("content-type")?.includes("application/json")) return json({ error: "Use the listener request form." }, 415, headers);
    let body; try { body = await request.json(); } catch { return json({ error: "Request could not be read." }, 400, headers); }
    if (body.website) return json({ ok: true, message: "Thanks. Your request was received for review." }, 202, headers);
    const name = cleanRequestText(body.name, 36);
    const topic = cleanRequestText(body.topic, 100);
    const message = cleanRequestText(body.message, 400);
    const discord = cleanRequestText(body.discord, 48);
    if (!name || !topic || !message) return json({ error: "Add your name, topic and message." }, 400, headers);
    if (name.length < 2 || topic.length < 3 || message.length < 8) return json({ error: "Please add a little more detail before sending." }, 400, headers);
    if (!await requestRateAllowed(request, env)) return json({ error: "Request limit reached. Please try again later." }, 429, headers);
    const id = Date.now().toString(36) + "-" + crypto.randomUUID();
    const record = { id, name, discord, topic, message, status: "pending", submittedAt: new Date().toISOString() };
    await env.BUCKET.put("requests/" + id + ".json", JSON.stringify(record), { httpMetadata: { contentType: "application/json" } });
    return json({ ok: true, message: "Your request is in the producer review queue." }, 201, headers);
  }
  if (url.pathname === "/api/requests" && request.method === "GET") {
    if (!isAdmin) return json({ error: "Producer access required." }, 401, headers);
    const listed = await env.BUCKET.list({ prefix: "requests/", limit: 100 });
    const items = [];
    for (const object of listed.objects) {
      const stored = await env.BUCKET.get(object.key);
      if (!stored) continue;
      try { items.push(await stored.json()); } catch {}
    }
    items.sort((a,b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
    return json({ ok: true, requests: items, truncated: listed.truncated }, 200, headers);
  }
  const match = url.pathname.match(/^\/api\/requests\/([a-z0-9-]+)$/);
  if (match && request.method === "PATCH") {
    if (!isAdmin) return json({ error: "Producer access required." }, 401, headers);
    let body; try { body = await request.json(); } catch { return json({ error: "Update could not be read." }, 400, headers); }
    const status = ["pending", "approved", "declined", "read"].includes(body.status) ? body.status : null;
    if (!status) return json({ error: "Choose a valid request status." }, 400, headers);
    const key = "requests/" + match[1] + ".json";
    const stored = await env.BUCKET.get(key);
    if (!stored) return json({ error: "Request not found." }, 404, headers);
    const record = await stored.json();
    record.status = status;
    record.reviewedAt = new Date().toISOString();
    await env.BUCKET.put(key, JSON.stringify(record), { httpMetadata: { contentType: "application/json" } });
    return json({ ok: true, request: record }, 200, headers);
  }
  if (url.pathname === "/api/rundown" && (request.method === "GET" || request.method === "PUT")) {
    if (!isAdmin) return json({ error: "Producer access required." }, 401, headers);
    const key = "producer/rundown.json";
    if (request.method === "GET") {
      const stored = await env.BUCKET.get(key);
      if (!stored) return json({ ok: true, cues: [], updatedAt: null }, 200, headers);
      try { const record = await stored.json(); return json({ ok: true, cues: Array.isArray(record.cues) ? record.cues.slice(0, 20) : [], updatedAt: record.updatedAt || null }, 200, headers); } catch { return json({ error: "Producer rundown data could not be read." }, 500, headers); }
    }
    if (!request.headers.get("content-type")?.includes("application/json")) return json({ error: "Use a JSON rundown update." }, 415, headers);
    let body; try { body = await request.json(); } catch { return json({ error: "Rundown update could not be read." }, 400, headers); }
    if (!Array.isArray(body.cues) || body.cues.length > 20) return json({ error: "Rundown must contain no more than 20 cues." }, 400, headers);
    const cues = body.cues.map(value => String(value || "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").replace(/[<>]/g, "").trim().slice(0, 110)).filter(Boolean);
    const record = { cues, updatedAt: new Date().toISOString() };
    await env.BUCKET.put(key, JSON.stringify(record), { httpMetadata: { contentType: "application/json" } });
    return json({ ok: true, cues, updatedAt: record.updatedAt }, 200, headers);
  }
  return null;
}

async function verifyCommunityTurnstile(token, request, env) {
  if (!env.TURNSTILE_SECRET || !token) return false;
  const form = new FormData();
  form.append("secret", env.TURNSTILE_SECRET);
  form.append("response", token);
  const ip = request.headers.get("CF-Connecting-IP");
  if (ip) form.append("remoteip", ip);
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
  if (!response.ok) return false;
  const result = await response.json();
  return result.success === true && result.action === "community_song_submit" && result.hostname === "flypzta.github.io";
}

function safeName(name) {
  const ext = (name.match(/\.[a-z0-9]{2,5}$/i) || [".mp3"])[0].toLowerCase();
  const base = name.replace(/\.[^.]+$/, "").normalize("NFKD").replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70) || "untitled";
  return base + ext;
}
function encodeBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
async function appendToPlaylist(env, track) {
  const api = "https://api.github.com/repos/FlyPzTa/FlyPz_HQ/contents/radio/playlist.json";
  const headers = { "authorization": "Bearer " + env.GITHUB_TOKEN, "accept": "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "FlyPZ-FM-Radio-Uploader" };
  const current = await fetch(api + "?ref=main", { headers });
  if (!current.ok) throw new Error("Could not read the official main playlist from GitHub (" + current.status + ").");
  const file = await current.json();
  const binary = atob(file.content.replace(/\s/g, ""));
  const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
  const tracks = JSON.parse(new TextDecoder().decode(bytes));
  if (!Array.isArray(tracks)) throw new Error("The official playlist is not a valid track list.");
  const numbers = tracks.map(t => Number(String(t.id || "").match(/^track-(\d+)$/)?.[1])).filter(Number.isFinite);
  if (numbers.length !== tracks.length) throw new Error("Existing track IDs need review; no catalogue changes were made.");
  const next = "track-" + String(Math.max(0, ...numbers) + 1).padStart(3, "0");
  const existing = track.submissionId ? tracks.find(t => t.submissionId === track.submissionId) : null;
  if (existing) return { entry: existing, publication: "already-published" };
  const entry = { id: next, title: track.title, artist: track.artist, duration: track.duration, url: track.url, ...(track.source ? { source: track.source } : {}), ...(track.submissionId ? { submissionId: track.submissionId } : {}) };
  tracks.push(entry);
  const content = encodeBase64(JSON.stringify(tracks, null, 2) + "\n");
  const update = await fetch(api, { method: "PUT", headers: { ...headers, "content-type": "application/json" }, body: JSON.stringify({ message: "Add " + entry.title + " to FlyPZ.fm rotation", content, sha: file.sha, branch: "main" }) });
  if (!update.ok) {
    const detail = await update.text();
    throw new Error("GitHub could not save the main playlist (" + update.status + "). " + detail.slice(0, 220));
  }
  // GitHub Actions publishes the Pages mirror from main. Keep one writer for that branch.
  return { entry, publication: "queued" };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const headers = cors(request);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (request.method === "GET" && url.pathname === "/api/health") {
      try {
        if (!env.BUCKET || !env.GITHUB_TOKEN) return json({ ok: false, workerReady: true, storageReady: !!env.BUCKET, githubReady: !!env.GITHUB_TOKEN, uploadAuthReady: !!env.UPLOAD_TOKEN, message: "A required private connection is not configured." }, 503, headers);
        const api = "https://api.github.com/repos/FlyPzTa/FlyPZ_HQ/contents/radio/playlist.json";
        const githubHeaders = { "authorization": "Bearer " + env.GITHUB_TOKEN, "accept": "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "FlyPZ-FM-Health-Check" };
        const response = await fetch(api + "?ref=main", { headers: githubHeaders });
        if (!response.ok) return json({ ok: false, workerReady: true, storageReady: !!env.BUCKET, githubReady: false, uploadAuthReady: !!env.UPLOAD_TOKEN, message: "The official playlist could not be reached from the uploader." }, 503, headers);
        const file = await response.json();
        const binary = atob(String(file.content || "").replace(/\s/g, ""));
        const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
        const tracks = JSON.parse(new TextDecoder().decode(bytes));
        if (!Array.isArray(tracks) || !tracks.length) return json({ ok: false, workerReady: true, storageReady: false, githubReady: true, uploadAuthReady: !!env.UPLOAD_TOKEN, message: "The official playlist is empty or invalid." }, 503, headers);
        const audio = new URL(String(tracks[0].url || ""));
        if (audio.origin !== url.origin || !audio.pathname.startsWith("/audio/tracks/")) throw new Error("Playlist sample URL is not a FlyPZ.fm audio object.");
        const key = decodeURIComponent(audio.pathname.slice(7));
        if (!key.startsWith("tracks/") || key.includes("..") || key.includes(String.fromCharCode(92))) throw new Error("Playlist sample key is invalid.");
        const stored = await env.BUCKET.head(key);
        const storageReady = !!stored;
        const ok = storageReady && !!env.UPLOAD_TOKEN;
        return json({ ok, workerReady: true, storageReady, githubReady: true, uploadAuthReady: !!env.UPLOAD_TOKEN, activeTracks: tracks.length, sampleTrackVerified: storageReady, checkedAt: new Date().toISOString(), message: ok ? "Uploader, private storage and official playlist are connected." : "The playlist is reachable, but the sample audio object or upload password is missing." }, ok ? 200 : 503, headers);
      } catch (error) {
        return json({ ok: false, workerReady: true, storageReady: !!env.BUCKET, githubReady: false, uploadAuthReady: !!env.UPLOAD_TOKEN, message: "Connection check failed safely: " + String(error.message || "unknown error").slice(0, 140) }, 503, headers);
      }
    }

    if (request.method === "GET" && url.pathname === "/api/community/status") {
      return json({ ok: true, ready: !!env.TURNSTILE_SECRET, sitekey: "0x4AAAAAAHHqKYY-1VQXt3Lf", maxUploadBytes: 20 * 1024 * 1024, message: env.TURNSTILE_SECRET ? "Community submissions are open." : "Community submissions are temporarily closed while upload security is finalized." }, 200, headers);
    }
    if (request.method === "POST" && url.pathname === "/api/community/submit") {
      if (!ALLOWED_ORIGINS.has(request.headers.get("Origin") || "")) return json({ error: "Submit from the official FLYPZ.fm community studio." }, 403, headers);
      if (!env.TURNSTILE_SECRET) return json({ error: "Community submissions are not open yet. Please try again soon." }, 503, headers);
      if (!request.headers.get("content-type")?.includes("multipart/form-data")) return json({ error: "Use the community song submission form." }, 415, headers);
      let form;
      try { form = await request.formData(); } catch { return json({ error: "Submission could not be read." }, 400, headers); }
      if (String(form.get("website") || "").trim()) return json({ ok: true, message: "Thanks. Your song was received for review." }, 202, headers);
      const title = cleanRequestText(form.get("title"), 100);
      const creator = cleanRequestText(form.get("creator"), 36);
      const prompt = cleanRequestText(form.get("prompt"), 500);
      const file = form.get("file");
      const consent = form.get("broadcastConsent") === "yes";
      const token = String(form.get("cf-turnstile-response") || "");
      if (!title || title.length < 2 || !creator || creator.length < 2 || !consent) return json({ error: "Add a song title, creator name and broadcast permission." }, 400, headers);
      if (!(file instanceof File) || !file.size || file.size > 20 * 1024 * 1024) return json({ error: "Choose an audio file up to 20 MB." }, 400, headers);
      if (!/\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(file.name)) return json({ error: "Supported formats: MP3, M4A, WAV, OGG, AAC and FLAC." }, 400, headers);
      let duration = Number(form.get("duration"));
      if (!Number.isInteger(duration) || duration < 1 || duration > 7200) return json({ error: "Enter the track length in seconds. It is usually detected automatically." }, 400, headers);
      let verified = false;
      try { verified = await verifyCommunityTurnstile(token, request, env); } catch {}
      if (!verified) return json({ error: "Complete the security check, then submit again." }, 403, headers);
      if (!await requestRateAllowed(request, env, "community-rate-limits", 2)) return json({ error: "Submission limit reached for this connection. Please try again later." }, 429, headers);
      const id = Date.now().toString(36) + "-" + crypto.randomUUID();
      const audioKey = "community-pending/audio/" + id + "-" + safeName(file.name);
      const contentType = file.type && file.type.startsWith("audio/") ? file.type : "audio/mpeg";
      try {
        const fixed = new FixedLengthStream(file.size);
        const putPromise = env.BUCKET.put(audioKey, fixed.readable, { httpMetadata: { contentType }, customMetadata: { submittedBy: creator, submissionId: id } });
        await Promise.all([file.stream().pipeTo(fixed.writable), putPromise]);
        const stored = await env.BUCKET.head(audioKey);
        if (!stored || stored.size !== file.size) throw new Error("Audio verification failed.");
        const record = { id, title, artist: creator, creator, prompt, duration, key: audioKey, originalName: file.name, bytes: file.size, contentType, status: "pending", submittedAt: new Date().toISOString(), broadcastConsent: true };
        await env.BUCKET.put("community-pending/records/" + id + ".json", JSON.stringify(record), { httpMetadata: { contentType: "application/json" } });
        return json({ ok: true, message: "Song submitted for review. It will not play on air until approved.", submission: { id, title, creator, status: "pending" } }, 202, headers);
      } catch (error) {
        await env.BUCKET.delete(audioKey).catch(() => {});
        return json({ error: error.message || "Song could not be submitted." }, 502, headers);
      }
    }
    if (url.pathname === "/api/community/review" && request.method === "GET") {
      if (!env.UPLOAD_TOKEN || request.headers.get("Authorization") !== "Bearer " + env.UPLOAD_TOKEN) return json({ error: "Producer access required." }, 401, headers);
      const listed = await env.BUCKET.list({ prefix: "community-pending/records/", limit: 100 });
      const submissions = [];
      for (const object of listed.objects) {
        const stored = await env.BUCKET.get(object.key);
        if (!stored) continue;
        try { { const item = await stored.json(); if (item.status === "pending") submissions.push(item); } } catch {}
      }
      submissions.sort((a,b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
      return json({ ok: true, submissions, truncated: listed.truncated }, 200, headers);
    }
    const communityReviewMatch = url.pathname.match(/^\/api\/community\/review\/([a-z0-9-]+)$/);
    if (communityReviewMatch && request.method === "PATCH") {
      if (!env.UPLOAD_TOKEN || request.headers.get("Authorization") !== "Bearer " + env.UPLOAD_TOKEN) return json({ error: "Producer access required." }, 401, headers);
      let body;
      try { body = await request.json(); } catch { return json({ error: "Review action could not be read." }, 400, headers); }
      if (!["approve", "reject"].includes(body.action)) return json({ error: "Choose approve or reject." }, 400, headers);
      const id = communityReviewMatch[1];
      const recordKey = "community-pending/records/" + id + ".json";
      const storedRecord = await env.BUCKET.get(recordKey);
      if (!storedRecord) return json({ error: "Submission not found or already reviewed." }, 404, headers);
      let record;
      try { record = await storedRecord.json(); } catch { return json({ error: "Submission record is damaged." }, 500, headers); }
      if (record.status !== "pending") return json({ error: "This submission has already been reviewed." }, 409, headers);
      if (body.action === "reject") {
        await env.BUCKET.delete(record.key);
        record.status = "rejected";
        record.reviewedAt = new Date().toISOString();
        await env.BUCKET.put("community-reviewed/" + id + ".json", JSON.stringify(record), { httpMetadata: { contentType: "application/json" } });
        await env.BUCKET.delete(recordKey);
        return json({ ok: true, status: "rejected", message: "Submission declined and pending audio deleted." }, 200, headers);
      }
      const pendingAudio = await env.BUCKET.get(record.key);
      if (!pendingAudio) return json({ error: "The submitted audio file is missing." }, 404, headers);
      const finalKey = "tracks/" + crypto.randomUUID() + "-" + safeName(record.originalName || record.title + ".mp3");
      let saved;
      try {
        await env.BUCKET.put(finalKey, pendingAudio.body, { httpMetadata: { contentType: record.contentType || "audio/mpeg", cacheControl: "public, max-age=31536000, immutable" }, customMetadata: { communitySubmissionId: id, creator: record.creator } });
        const audioUrl = new URL("/audio/" + finalKey, request.url).toString();
        saved = await appendToPlaylist(env, { title: record.title, artist: record.creator, duration: record.duration, url: audioUrl, source: "community", submissionId: id });
        if (saved.entry.url !== audioUrl) await env.BUCKET.delete(finalKey).catch(() => {});
      } catch (error) {
        await env.BUCKET.delete(finalKey).catch(() => {});
        return json({ error: error.message || "Song could not be approved." }, 502, headers);
      }
      record.status = "approved";
      record.track = saved.entry;
      record.reviewedAt = new Date().toISOString();
      let cleanupWarning = "";
      try {
        await env.BUCKET.put(recordKey, JSON.stringify(record), { httpMetadata: { contentType: "application/json" } });
        await env.BUCKET.put("community-reviewed/" + id + ".json", JSON.stringify(record), { httpMetadata: { contentType: "application/json" } });
        await env.BUCKET.delete(record.key);
        await env.BUCKET.delete(recordKey);
      } catch {
        cleanupWarning = "The song is live; pending review cleanup will need a retry.";
      }
      return json({ ok: true, status: "approved", track: saved.entry, warning: cleanupWarning, message: "Approved song added to the official playlist." }, 200, headers);
    }

    if (url.pathname === "/api/requests" || /^\/api\/requests\//.test(url.pathname) || url.pathname === "/api/rundown") {
      const handled = await handleListenerRequest(request, env, url, headers);
      if (handled) return handled;
    }
    if ((request.method === "GET" || request.method === "HEAD") && url.pathname.startsWith("/audio/")) {
      let key;
      try { key = decodeURIComponent(url.pathname.slice(7)); } catch { return new Response("Not found", { status: 404, headers }); }
      if (!key.startsWith("tracks/") || key.includes("..") || key.includes(String.fromCharCode(92)) || key.split("/").some(part => !part || part === "." || part === "..")) return new Response("Not found", { status: 404, headers });
      const responseHeaders = { ...headers, "cache-control": "public, max-age=31536000, immutable", "accept-ranges": "bytes" };
      const meta = await env.BUCKET.head(key);
      if (!meta) return new Response("Not found", { status: 404, headers: responseHeaders });
      responseHeaders["content-type"] = meta.httpMetadata?.contentType || "audio/mpeg";
      if (request.method === "HEAD") {
        responseHeaders["content-length"] = String(meta.size);
        return new Response(null, { status: 200, headers: responseHeaders });
      }
      const range = request.headers.get("Range");
      let object;
      let status = 200;
      if (range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(range);
        if (!match || (!match[1] && !match[2])) return new Response("Invalid range", { status: 416, headers: { ...responseHeaders, "content-range": "bytes */" + meta.size } });
        let start;
        let end;
        if (!match[1]) {
          const suffixLength = Number(match[2]);
          if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) return new Response("Invalid range", { status: 416, headers: { ...responseHeaders, "content-range": "bytes */" + meta.size } });
          start = Math.max(meta.size - suffixLength, 0);
          end = meta.size - 1;
        } else {
          start = Number(match[1]);
          end = match[2] ? Math.min(Number(match[2]), meta.size - 1) : meta.size - 1;
        }
        if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= meta.size || end < start) return new Response("Invalid range", { status: 416, headers: { ...responseHeaders, "content-range": "bytes */" + meta.size } });
        object = await env.BUCKET.get(key, { range: { offset: start, length: end - start + 1 } });
        if (!object) return new Response("Not found", { status: 404, headers: responseHeaders });
        responseHeaders["content-range"] = "bytes " + start + "-" + end + "/" + meta.size;
        responseHeaders["content-length"] = String(object.size);
        status = 206;
      } else {
        object = await env.BUCKET.get(key);
        if (!object) return new Response("Not found", { status: 404, headers: responseHeaders });
        responseHeaders["content-length"] = String(object.size);
      }
      return new Response(object.body, { status, headers: responseHeaders });
    }
    if (request.method !== "POST" || url.pathname !== "/api/upload") return json({ error: "FlyPZ.fm upload endpoint." }, 404, headers);
    if (!env.UPLOAD_TOKEN || request.headers.get("Authorization") !== "Bearer " + env.UPLOAD_TOKEN) return json({ error: "Upload access denied." }, 401, headers);
    let form;
    try { form = await request.formData(); } catch { return json({ error: "Upload form could not be read." }, 400, headers); }
    const file = form.get("file");
    const title = String(form.get("title") || "").trim();
    const artist = String(form.get("artist") || "").trim();
    const duration = Number(form.get("duration"));
    if (!(file instanceof File) || !file.size || file.size > MAX_BYTES) return json({ error: "Choose an audio file up to 100 MB." }, 400, headers);
    if (!/\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(file.name)) return json({ error: "Supported formats: MP3, M4A, WAV, OGG, AAC and FLAC." }, 400, headers);
    if (!title || title.length > 120 || !artist || artist.length > 120 || !Number.isInteger(duration) || duration < 1 || duration > 7200) return json({ error: "Check title, artist and duration." }, 400, headers);
    const key = "tracks/" + crypto.randomUUID() + "-" + safeName(file.name);
    const contentType = file.type && file.type.startsWith("audio/") ? file.type : "audio/mpeg";
    try {
      const fixed = new FixedLengthStream(file.size);
      const putPromise = env.BUCKET.put(key, fixed.readable, { httpMetadata: { contentType, cacheControl: "public, max-age=31536000, immutable" }, customMetadata: { originalName: file.name } });
      await Promise.all([file.stream().pipeTo(fixed.writable), putPromise]);
      const stored = await env.BUCKET.head(key);
      if (!stored || stored.size !== file.size) throw new Error("R2 upload verification failed.");
    } catch (error) {
      await env.BUCKET.delete(key).catch(() => {});
      return json({ error: error.message || "Audio could not be stored in R2." }, 502, headers);
    }
    const audioUrl = new URL("/audio/" + key, request.url).toString();
    try {
      const saved = await appendToPlaylist(env, { title, artist, duration, url: audioUrl });
      return json({ ok: true, track: saved.entry, warning: saved.pagesSyncWarning, message: "Uploaded and added to the official FlyPZ.fm playlist. Website publication is automatic." }, 201, headers);
    } catch (error) {
      await env.BUCKET.delete(key);
      return json({ error: error.message || "Playlist save failed. The uploaded file was rolled back." }, 502, headers);
    }
  }
};
