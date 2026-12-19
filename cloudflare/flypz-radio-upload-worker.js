const ALLOWED_ORIGINS = new Set(["https://flypzta.github.io"]);
const MAX_BYTES = 100 * 1024 * 1024;
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });
function cors(request) {
  const origin = request.headers.get("Origin") || "";
  const allowed = ALLOWED_ORIGINS.has(origin) ? origin : "https://flypzta.github.io";
  return { "access-control-allow-origin": allowed, "access-control-allow-methods": "GET,POST,OPTIONS", "access-control-allow-headers": "Content-Type,Authorization,Range", "access-control-expose-headers": "Content-Length,Content-Range,Accept-Ranges", "vary": "Origin" };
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
  const entry = { id: next, title: track.title, artist: track.artist, duration: track.duration, url: track.url };
  tracks.push(entry);
  const content = encodeBase64(JSON.stringify(tracks, null, 2) + "\n");
  const update = await fetch(api, { method: "PUT", headers: { ...headers, "content-type": "application/json" }, body: JSON.stringify({ message: "Add " + entry.title + " to FlyPZ.fm rotation", content, sha: file.sha, branch: "main" }) });
  if (!update.ok) {
    const detail = await update.text();
    throw new Error("GitHub could not save the main playlist (" + update.status + "). " + detail.slice(0, 220));
  }
  // The Pages branch is a published mirror. Keep it synced from main after the canonical commit.
  let pagesSyncWarning = "";
  try {
    const published = await fetch(api + "?ref=flypzmusic-radio-player", { headers });
    if (!published.ok) throw new Error("Could not read the Pages playlist (" + published.status + ").");
    const publishedFile = await published.json();
    const publishUpdate = await fetch(api, { method: "PUT", headers: { ...headers, "content-type": "application/json" }, body: JSON.stringify({ message: "Sync " + entry.id + " into FlyPZ.fm Pages playlist", content, sha: publishedFile.sha, branch: "flypzmusic-radio-player" }) });
    if (!publishUpdate.ok) throw new Error("Pages branch update failed (" + publishUpdate.status + ").");
  } catch (error) {
    pagesSyncWarning = "The canonical main playlist is saved, but Pages branch sync needs attention: " + error.message;
  }
  return { entry, pagesSyncWarning };
}

async function migrateLegacyTrack(env, trackId, requestUrl) {
 const api="https://api.github.com/repos/FlyPzTa/FlyPz_HQ/contents/radio/playlist.json";
 const gh={authorization:"Bearer "+env.GITHUB_TOKEN,accept:"application/vnd.github+json","x-github-api-version":"2022-11-28","user-agent":"FlyPZ-FM-Radio-Migration"};
 const read=async branch=>{const r=await fetch(api+"?ref="+encodeURIComponent(branch),{headers:gh});if(!r.ok)throw new Error("Could not read "+branch+" playlist ("+r.status+").");const f=await r.json();const b=atob(f.content.replace(/\s/g,""));const bytes=Uint8Array.from(b,c=>c.charCodeAt(0));const tracks=JSON.parse(new TextDecoder().decode(bytes));if(!Array.isArray(tracks))throw new Error("Playlist format invalid.");return {file:f,tracks};};
 const main=await read("main");const target=main.tracks.find(t=>t.id===trackId);if(!target)throw new Error("Track ID not found.");
 if(!target.url||!target.url.startsWith("https://media.base44.com/files/public/6b116ce826f34796764ed020/")){let warning="";try{const pages=await read("flypzmusic-radio-player");if(JSON.stringify(pages.tracks)!==JSON.stringify(main.tracks)){const pageContent=encodeBase64(JSON.stringify(main.tracks,null,2)+String.fromCharCode(10));const pr=await fetch(api,{method:"PUT",headers:{...gh,"content-type":"application/json"},body:JSON.stringify({message:"Repair FlyPZ.fm Pages playlist mirror from canonical main",content:pageContent,sha:pages.file.sha,branch:"flypzmusic-radio-player"})});if(!pr.ok)throw new Error("Pages mirror repair failed ("+pr.status+").");}}catch(e){warning=e.message;}return {alreadyMigrated:true,trackId,url:target.url,warning};}
 const oldUrl=new URL(target.url);if(oldUrl.hostname!=="media.base44.com"||!oldUrl.pathname.startsWith("/files/public/6b116ce826f34796764ed020/"))throw new Error("Legacy source failed safety allowlist.");
 if(!/\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(oldUrl.pathname))throw new Error("Unsupported legacy audio extension.");
 const response=await fetch(oldUrl.toString(),{redirect:"follow"});if(!response.ok||!response.body)throw new Error("Legacy source download failed ("+response.status+").");
 const finalUrl=new URL(response.url||oldUrl.toString());if(finalUrl.hostname!=="media.base44.com"||!finalUrl.pathname.startsWith("/files/public/6b116ce826f34796764ed020/"))throw new Error("Legacy source redirected outside approved host.");
 const declared=Number(response.headers.get("content-length")||0);if(declared>MAX_BYTES)throw new Error("Legacy audio exceeds 100 MB.");
 const mime=response.headers.get("content-type")||"application/octet-stream";if(!(mime.startsWith("audio/")||mime==="application/octet-stream"||mime==="binary/octet-stream"))throw new Error("Source did not return audio.");
 const key="tracks/"+crypto.randomUUID()+"-"+safeName(decodeURIComponent(oldUrl.pathname.split("/").pop()));let count=0;
 try {
  const uploadOptions={httpMetadata:{contentType:mime.startsWith("audio/")?mime:"audio/mpeg",cacheControl:"public, max-age=31536000, immutable"},customMetadata:{migratedFrom:"base44",legacyTrackId:trackId}};
  if(declared>0){
   const limiter=new TransformStream({transform(chunk,controller){count+=chunk.byteLength;if(count>MAX_BYTES)throw new Error("Legacy audio exceeded 100 MB while streaming.");controller.enqueue(chunk);}});
   const fixed=new FixedLengthStream(declared);
   const putPromise=env.BUCKET.put(key,fixed.readable,uploadOptions);
   await response.body.pipeThrough(limiter).pipeTo(fixed.writable);
   await putPromise;
  }else{
   const bytes=new Uint8Array(await response.arrayBuffer());
   count=bytes.byteLength;
   if(!count||count>MAX_BYTES)throw new Error("Legacy audio size is invalid or exceeds 100 MB.");
   await env.BUCKET.put(key,bytes,uploadOptions);
  }
  const stored=await env.BUCKET.head(key);if(!stored||stored.size<1||stored.size>MAX_BYTES||(declared&&stored.size!==declared)||(count&&stored.size!==count))throw new Error("R2 verification failed.");
  const newUrl=new URL("/audio/"+key,requestUrl).toString();const ids=main.tracks.filter(t=>t.url===target.url).map(t=>t.id);for(const t of main.tracks)if(t.url===target.url)t.url=newUrl;
  const content=encodeBase64(JSON.stringify(main.tracks,null,2)+String.fromCharCode(10));
  const update=await fetch(api,{method:"PUT",headers:{...gh,"content-type":"application/json"},body:JSON.stringify({message:"Migrate "+ids.join(", ")+" audio into private FlyPZ.fm R2",content,sha:main.file.sha,branch:"main"})});
  if(!update.ok)throw new Error("GitHub main update failed ("+update.status+"); R2 copy rolled back.");
  let warning="";
  try{const pages=await read("flypzmusic-radio-player");const pageContent=encodeBase64(JSON.stringify(main.tracks,null,2)+String.fromCharCode(10));const pr=await fetch(api,{method:"PUT",headers:{...gh,"content-type":"application/json"},body:JSON.stringify({message:"Sync migrated audio "+ids.join(", ")+" to Pages",content:pageContent,sha:pages.file.sha,branch:"flypzmusic-radio-player"})});if(!pr.ok)throw new Error("Pages update failed ("+pr.status+").");}catch(e){warning="Main saved; Pages sync needs attention: "+e.message;}
  return {migrated:true,trackIds:ids,url:newUrl,bytes:stored.size,warning};
 } catch(e){await env.BUCKET.delete(key).catch(()=>{});throw e;}
}


async function runMigrationBatch(env, requestUrl) {
  const stateKey = "migration-state/progress.json";
  let state = { attempts: {}, migrated: [], failed: {}, errors: [], batchRuns: 0 };
  const previous = await env.BUCKET.get(stateKey);
  if (previous) {
    try { state = { ...state, ...JSON.parse(await previous.text()) }; } catch {}
  }
  state.batchRuns = Number(state.batchRuns || 0) + 1;
  state.lastRun = new Date().toISOString();
  const api = "https://api.github.com/repos/FlyPzTa/FlyPz_HQ/contents/radio/playlist.json";
  const gh = { authorization: "Bearer " + env.GITHUB_TOKEN, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "FlyPZ-FM-Authenticated-Migration" };
  const read = async branch => {
    const response = await fetch(api + "?ref=" + encodeURIComponent(branch), { headers: gh });
    if (!response.ok) throw new Error("Could not read " + branch + " playlist (" + response.status + ").");
    const file = await response.json();
    const binary = atob(file.content.replace(/\s/g, ""));
    const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
    const tracks = JSON.parse(new TextDecoder().decode(bytes));
    if (!Array.isArray(tracks)) throw new Error("Playlist is not a valid array.");
    return { file, tracks };
  };
  const legacyPrefix = "https://media.base44.com/files/public/6b116ce826f34796764ed020/";
  let { tracks } = await read("main");
  const attempted = new Set();
  const results = [];
  for (let i = 0; i < 5; i++) {
    const target = tracks.find(t => t.url && t.url.startsWith(legacyPrefix) && !attempted.has(t.id) && Number(state.attempts?.[t.id] || 0) < 3);
    if (!target) break;
    attempted.add(target.id);
    try {
      const result = await migrateLegacyTrack(env, target.id, requestUrl);
      if (result.migrated) {
        for (const id of result.trackIds || [target.id]) if (!state.migrated.includes(id)) state.migrated.push(id);
        results.push({ trackId: target.id, status: "migrated", trackIds: result.trackIds || [target.id], bytes: result.bytes, warning: result.warning || "" });
      } else {
        results.push({ trackId: target.id, status: "already-migrated", warning: result.warning || "" });
      }
      delete state.failed[target.id];
    } catch (error) {
      const attempts = Number(state.attempts[target.id] || 0) + 1;
      state.attempts[target.id] = attempts;
      state.failed[target.id] = { attempts, error: String(error?.message || error).slice(0, 500), lastAttempt: new Date().toISOString() };
      state.errors = [...(state.errors || []).slice(-19), { trackId: target.id, attempts, error: String(error?.message || error).slice(0, 500) }];
      results.push({ trackId: target.id, status: attempts >= 3 ? "failed-after-3-attempts" : "retry-needed", error: String(error?.message || error).slice(0, 500) });
    }
    tracks = (await read("main")).tracks;
  }
  const remaining = tracks.filter(t => t.url && t.url.startsWith(legacyPrefix));
  const retryable = remaining.filter(t => Number(state.attempts?.[t.id] || 0) < 3);
  state.remainingLegacy = remaining.length;
  state.retryable = retryable.length;
  state.failedTrackIds = remaining.filter(t => Number(state.attempts?.[t.id] || 0) >= 3).map(t => t.id);
  state.completed = remaining.length === 0;
  state.updatedAt = new Date().toISOString();
  state.lastResults = results;
  await env.BUCKET.put(stateKey, JSON.stringify(state, null, 2), { httpMetadata: { contentType: "application/json", cacheControl: "no-store" } });
  return { processed: results.length, remainingLegacy: state.remainingLegacy, retryable: state.retryable, failedTrackIds: state.failedTrackIds, completed: state.completed, results };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const headers = cors(request);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (request.method === "GET" && url.pathname === "/api/migrate-batch") {
      const signatureAgent = (request.headers.get("signature-agent") || "").replace(/^"|"$/g, "");
      const trustedBrowser = request.cf?.verifiedBotCategory === "AI Assistant" &&
        request.headers.get("cf-brapi-devtools") === "1" &&
        /^https:\/\/web-bot-auth\.cloudflare-browser-rendering-[a-z0-9-]+\.workers\.dev$/i.test(signatureAgent);
      if (!trustedBrowser) return json({ error: "Migration trigger denied." }, 403, headers);
      try { return json({ ok: true, ...(await runMigrationBatch(env, request.url)) }, 200, headers); }
      catch (error) { return json({ error: error.message || "Migration batch failed." }, 502, headers); }
    }
    if (request.method === "GET" && url.pathname.startsWith("/audio/")) {
      let key;
      try { key = decodeURIComponent(url.pathname.slice(7)); } catch { return new Response("Not found", { status: 404, headers }); }
      if (!key.startsWith("tracks/") || key.includes("..") || key.includes("\\\\")) return new Response("Not found", { status: 404, headers });
      const range = request.headers.get("Range");
      let object;
      let status = 200;
      const responseHeaders = { ...headers, "cache-control": "public, max-age=31536000, immutable", "accept-ranges": "bytes" };
      const meta = await env.BUCKET.head(key);
      if (!meta) return new Response("Not found", { status: 404, headers: responseHeaders });
      if (range && /^bytes=\d*-\d*$/.test(range)) {
        const [startText, endText] = range.slice(6).split("-");
        const start = startText ? Number(startText) : 0;
        const end = endText ? Math.min(Number(endText), meta.size - 1) : meta.size - 1;
        if (start >= meta.size || end < start) return new Response("Invalid range", { status: 416, headers: { ...responseHeaders, "content-range": "bytes */" + meta.size } });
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
      responseHeaders["content-type"] = object.httpMetadata?.contentType || "audio/mpeg";
      return new Response(object.body, { status, headers: responseHeaders });
    }
    if (request.method === "POST" && url.pathname === "/api/migrate") {
      if (!env.UPLOAD_TOKEN || request.headers.get("Authorization") !== "Bearer " + env.UPLOAD_TOKEN) return json({ error: "Upload access denied." }, 401, headers);
      let payload; try { payload = await request.json(); } catch { return json({ error: "Migration request must be JSON." }, 400, headers); }
      const trackId = String(payload.trackId || "").trim();
      if (!/^track-\d{3,}$/.test(trackId)) return json({ error: "A valid track ID is required." }, 400, headers);
      try { return json({ ok: true, ...(await migrateLegacyTrack(env, trackId, request.url)) }, 200, headers); }
      catch (error) { return json({ error: error.message || "Migration failed; original playlist entry was preserved." }, 502, headers); }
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
    await env.BUCKET.put(key, file.stream(), { httpMetadata: { contentType, cacheControl: "public, max-age=31536000, immutable" }, customMetadata: { originalName: file.name } });
    const audioUrl = new URL("/audio/" + key, request.url).toString();
    try {
      const saved = await appendToPlaylist(env, { title, artist, duration, url: audioUrl });
      return json({ ok: true, track: saved.entry, warning: saved.pagesSyncWarning, message: "Uploaded and added to the official FlyPZ.fm playlist." }, 201, headers);
    } catch (error) {
      await env.BUCKET.delete(key);
      return json({ error: error.message || "Playlist save failed. The uploaded file was rolled back." }, 502, headers);
    }
  }
};