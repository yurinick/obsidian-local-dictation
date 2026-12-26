var k=Object.defineProperty;var Q=Object.getOwnPropertyDescriptor;var N=Object.getOwnPropertyNames;var j=Object.prototype.hasOwnProperty;var O=(a,e)=>{for(var t in e)k(a,t,{get:e[t],enumerable:!0})},U=(a,e,t,s)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of N(e))!j.call(a,r)&&r!==t&&k(a,r,{get:()=>e[r],enumerable:!(s=Q(e,r))||s.enumerable});return a};var F=a=>U(k({},"__esModule",{value:!0}),a);var q={};O(q,{default:()=>v});module.exports=F(q);var c=require("obsidian");var C="avak-local-assets-v1";var h="assets",m="https://raw.githubusercontent.com/dkaraush/tinyasr/39021c5372df3d311c9968583c60331e03ab097b",d={lid:{id:"tinylid.bin",label:"TinyLID",url:`${m}/models/tinylid.bin.gz`,gzipped:!0,approxBytes:39e5},"lt-lv":{id:"lt-lv.tzf",label:"\u041B\u0438\u0442\u043E\u0432\u0441\u043A\u0438\u0439",url:`${m}/models/lt-lv.tzf.gz`,gzipped:!0,approxBytes:37e6},wasm:{id:"tinyasr.wasm",label:"TinyASR",url:`${m}/web/tinyasr.wasm`,gzipped:!1,approxBytes:15e5},vad:{id:"silero_vad.onnx",label:"Silero VAD",url:`${m}/models/silero_vad.onnx.gz`,gzipped:!0,approxBytes:18e5},"en-ru-uk":{id:"en-ru-uk.tzf",label:"\u0420\u0443\u0441\u0441\u043A\u0438\u0439 / \u0430\u043D\u0433\u043B\u0438\u0439\u0441\u043A\u0438\u0439",url:`${m}/models/en-ru-uk.tzf.gz`,gzipped:!0,approxBytes:335e5}},E={auto:"en-ru-uk","ru-en":"en-ru-uk",ru:"en-ru-uk",en:"en-ru-uk",lt:"lt-lv"},_={auto:"\u0410\u0432\u0442\u043E (\u0440\u0443\u0441\u0441\u043A\u0438\u0439 / \u0430\u043D\u0433\u043B\u0438\u0439\u0441\u043A\u0438\u0439 / \u043B\u0438\u0442\u043E\u0432\u0441\u043A\u0438\u0439)","ru-en":"\u0420\u0443\u0441\u0441\u043A\u0438\u0439 + \u0430\u043D\u0433\u043B\u0438\u0439\u0441\u043A\u0438\u0439 (\u0430\u0432\u0442\u043E)",ru:"\u0420\u0443\u0441\u0441\u043A\u0438\u0439",en:"\u0410\u043D\u0433\u043B\u0438\u0439\u0441\u043A\u0438\u0439",lt:"\u041B\u0438\u0442\u043E\u0432\u0441\u043A\u0438\u0439"};function g(a){return[d.wasm,d.vad,d[E[a]],...["auto","ru-en"].includes(a)?[d.lid]:[],...a==="auto"?[d["lt-lv"]]:[]]}var H={"tinyasr.wasm":"feaf674f85b66ff80243397f3c10f103d5eef92ffae277490601ea45af2eb0e7","en-ru-uk.tzf":"5215d4e6c90b9c119f1267862d83833ba5b6ea9c28c5df4ebefe4265e26f2f53","lt-lv.tzf":"908d833e27a77289c20ff114b9567e45836d33eb7b79af037df649906b7d6991","silero_vad.onnx":"4f4fd094f7d05a852d037c5c190c91fd2c0b87047f4f788da63ad7322e7fbc13","tinylid.bin":"3c5a84e8ef21c8245f07a9fe1f3ea2c0bf1366b2a2db7ecc26668d491ecf8e79"},y=class{constructor(){this.activeDownloads=new Map}openDb(){return new Promise((e,t)=>{let s=indexedDB.open(C,1);s.onupgradeneeded=()=>{let r=s.result;r.objectStoreNames.contains(h)||r.createObjectStore(h,{keyPath:"id"})},s.onsuccess=()=>e(s.result),s.onerror=()=>t(s.error||new Error("Failed to open IndexedDB"))})}async ensureCoreAssets(e){let[t,s]=await Promise.all([this.ensureAsset(d.wasm,e),this.ensureAsset(d.vad,e)]);return{wasm:t,vad:s}}getModelDescriptor(e){let t=E[e];if(!t||!d[t])throw new Error(`No offline speech model is configured for: ${e}`);return d[t]}async ensureLanguageModel(e,t){return this.ensureAsset(this.getModelDescriptor(e),t)}async getAssetStatus(){let e=Object.values(d),t=await Promise.all(e.map(s=>this.getRecord(s.id)));return e.map((s,r)=>({...s,cached:!!t[r],sizeBytes:t[r]?.sizeBytes||0}))}async deleteAsset(e){let t=await this.openDb();return new Promise((s,r)=>{let i=t.transaction(h,"readwrite");i.objectStore(h).delete(e),i.oncomplete=()=>{t.close(),s()},i.onerror=()=>{t.close(),r(i.error||new Error("Failed to delete cached asset"))}})}async deleteAllAssets(){let e=await this.openDb();return new Promise((t,s)=>{let r=e.transaction(h,"readwrite");r.objectStore(h).clear(),r.oncomplete=()=>{e.close(),t()},r.onerror=()=>{e.close(),s(r.error||new Error("Failed to clear IndexedDB"))}})}async ensureAsset(e,t){let s=await this.getRecord(e.id);if(s)return s.data;let r=this.activeDownloads.get(e.id);if(r)return r;let i=this.downloadAndStore(e,t).finally(()=>{this.activeDownloads.delete(e.id)});return this.activeDownloads.set(e.id,i),i}async downloadAndStore(e,t){let s=await fetch(e.url,{credentials:"omit",referrerPolicy:"no-referrer"});if(!s.ok)throw new Error(`Failed to download ${e.label} (HTTP ${s.status}).`);let r=s.headers.get("content-length"),i=r?parseInt(r,10):e.approxBytes,o;if(s.body){let u=s.body.getReader(),f=[],p=0;for(;;){let{done:w,value:T}=await u.read();if(w)break;if(T&&(f.push(T),p+=T.byteLength,t)){let z=i>0?Math.min(100,Math.round(p/i*100)):0;t({assetLabel:e.label,loadedBytes:p,totalBytes:i,percent:z})}}o=new Uint8Array(p);let R=0;for(let w of f)o.set(w,R),R+=w.byteLength}else o=new Uint8Array(await s.arrayBuffer()),t&&t({assetLabel:e.label,loadedBytes:o.byteLength,totalBytes:o.byteLength,percent:100});let n=H[e.id];if(n&&globalThis.crypto?.subtle){let u=await crypto.subtle.digest("SHA-256",o);if(Array.from(new Uint8Array(u),p=>p.toString(16).padStart(2,"0")).join("")!==n)throw new Error(`SHA-256 mismatch: ${e.label}`)}let l=e.gzipped?await this.gunzip(o):o.buffer;return await this.saveRecord({id:e.id,sizeBytes:l.byteLength,savedAt:Date.now(),data:l}),l}async gunzip(e){if(typeof DecompressionStream>"u")throw new Error("DecompressionStream('gzip') is not supported in this WebView.");let t=new Uint8Array(e),s=new Blob([t.buffer]).stream().pipeThrough(new DecompressionStream("gzip"));return await new Response(s).arrayBuffer()}async getRecord(e){let t=await this.openDb();return new Promise((s,r)=>{let o=t.transaction(h,"readonly").objectStore(h).get(e);o.onsuccess=()=>{t.close(),s(o.result||null)},o.onerror=()=>{t.close(),r(o.error||new Error("Failed to read asset from IndexedDB"))}})}async saveRecord(e){let t=await this.openDb();return new Promise((s,r)=>{let i=t.transaction(h,"readwrite");i.objectStore(h).put(e),i.oncomplete=()=>{t.close(),s()},i.onerror=()=>{t.close(),r(i.error||new Error("Failed to save asset to IndexedDB"))}})}};var W=`
let x = null;
let M = 0;
let extraModel = 0;
let lidHandle = 0;
let lidLanguages = [];
let autoLang = null;
let autoLast = null;
let autoParts = [];
let autoCount = 0;
let autoStart = 0;
let autoVoice = 0;
let autoQuiet = 0;
let autoPending = new Float32Array(0);
let active = false;
const AUTO_MODES = { auto: ["ru", "en", "lt"], "ru-en": ["ru", "en"] };

let S = 0;
let pcmPtr = 0;
let pcmCap = 0;
let sessionClock0 = 0;
let sessionPushedSamples = 0;
let audioPort = null;
let directQueue = [];
let directQueuedSamples = 0;
let directDrainScheduled = false;
let lastDirectPushEnd = 0;
const MAX_DIRECT_QUEUE_SAMPLES = 24000; // 1.5s latency ceiling \u2014 preserves short Persian syllables under CPU spikes
const BEAM = 1;
const decoder = new TextDecoder("utf-8");
const encoder = new TextEncoder();

function mem() { return new Uint8Array(x.memory.buffer); }

function str(ptr) {
  if (!ptr) return "";
  const u8 = mem();
  let end = ptr;
  while (u8[end] !== 0) end++;
  return decoder.decode(u8.subarray(ptr, end));
}

function put(bytes) {
  const p = x.tinyasr_alloc(bytes.length);
  if (!p) throw new Error("tinyasr_alloc failed.");
  mem().set(bytes, p);
  return [p, bytes.length];
}

function putStr(s) {
  const bytes = encoder.encode(s + "\\0");
  return put(bytes);
}

function free(pair) {
  if (pair && pair[0]) x.tinyasr_dealloc(pair[0], pair[1]);
}

function ensurePcmBuffer(byteLen) {
  if (pcmPtr && pcmCap >= byteLen) return pcmPtr;
  if (pcmPtr) {
    x.tinyasr_dealloc(pcmPtr, pcmCap);
    pcmPtr = 0;
    pcmCap = 0;
  }
  const allocSize = Math.max(byteLen, 32768);
  const p = x.tinyasr_alloc(allocSize);
  if (!p) throw new Error("tinyasr_alloc failed for PCM buffer.");
  pcmPtr = p;
  pcmCap = allocSize;
  return pcmPtr;
}

function withPcm(f32, fn) {
  const byteLen = f32.length * 4;
  const p = ensurePcmBuffer(byteLen);
  new Float32Array(x.memory.buffer, p, f32.length).set(f32);
  return fn(p);
}

function extractWordText(w) {
  if (typeof w === "string") return w;
  if (w && typeof w === "object") {
    for (const k of ["text", "word", "w", "t"]) {
      if (typeof w[k] === "string" && w[k]) return w[k];
    }
  }
  return "";
}

function extractNumField(obj, keys) {
  if (!obj || typeof obj !== "object") return null;
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === "number" && Number.isFinite(v)) return v;
  }
  return null;
}

function normalizeWorkerAudioSec(rawTs, clock0, maxAudioSec) {
  if (typeof rawTs !== "number" || !Number.isFinite(rawTs)) return null;
  const maxSec = Math.max(1, maxAudioSec || 0);
  // 1) Relative to sessionClock0 (seconds)
  if (clock0 > 10 && rawTs >= clock0 - 2 && rawTs <= clock0 + maxSec + 6) {
    return Math.max(0, rawTs - clock0);
  }
  // 2) Relative to sessionClock0 (milliseconds)
  const clock0Ms = clock0 * 1000;
  if (clock0 > 10 && rawTs >= clock0Ms - 2000 && rawTs <= clock0Ms + (maxSec + 6) * 1000) {
    return Math.max(0, (rawTs - clock0Ms) / 1000);
  }
  // 3) 0-based seconds
  if (rawTs >= 0 && rawTs <= maxSec + 3) {
    return rawTs;
  }
  // 4) 0-based milliseconds
  if (rawTs > maxSec + 3 && rawTs >= 50 && rawTs <= (maxSec + 3) * 1000) {
    return rawTs / 1000;
  }
  return null;
}

const START_TS_KEYS = ["start", "t0", "start_sec", "startSec", "from", "s", "begin", "start_ms", "ts", "offset"];
const END_TS_KEYS = ["end", "t1", "end_sec", "endSec", "to", "e", "end_ms", "te"];

function extractTimedWords(arr, clock0, maxAudioSec) {
  if (!Array.isArray(arr) || !arr.length) return null;
  const result = [];
  let hasAnyTs = false;
  for (const w of arr) {
    const txt = extractWordText(w).trim();
    if (!txt) continue;
    const rawS = extractNumField(w, START_TS_KEYS);
    const rawE = extractNumField(w, END_TS_KEYS);
    const startSec = normalizeWorkerAudioSec(rawS, clock0, maxAudioSec);
    const endSec = normalizeWorkerAudioSec(rawE, clock0, maxAudioSec);
    if (startSec !== null) hasAnyTs = true;
    result.push({ text: txt, startSec, endSec });
  }
  return hasAnyTs ? result : null;
}

function wordsToText(arr) {
  if (!arr) return "";
  let raw = "";
  if (typeof arr === "string") {
    raw = arr.trim();
  } else if (Array.isArray(arr)) {
    raw = arr
      .map(extractWordText)
      .filter(Boolean)
      .join(" ");
  }
  return raw
    .replace(/\\s+([.,!?;:\u060C\u061B\u061F])/g, "$1")
    .trim();
}

function parseEvents(rawJson, clock0, maxAudioSec) {
  if (!rawJson) return [];
  let ev = [];
  try { ev = JSON.parse(rawJson); } catch (_) { return []; }
  const out = [];
  for (const e of ev) {
    if (e.type === "commit") {
      const words = extractTimedWords(e.words, clock0, maxAudioSec);
      const firstWordTs = words ? (words.find((w) => w.startSec !== null)?.startSec ?? null) : null;
      const lastWordTs = words ? ([...words].reverse().find((w) => w.endSec !== null || w.startSec !== null) || null) : null;
      const evStart = firstWordTs !== null
        ? firstWordTs
        : normalizeWorkerAudioSec(extractNumField(e, START_TS_KEYS), clock0, maxAudioSec);
      const evEnd = lastWordTs
        ? (lastWordTs.endSec ?? lastWordTs.startSec)
        : normalizeWorkerAudioSec(extractNumField(e, END_TS_KEYS), clock0, maxAudioSec);
      out.push({
        type: "commit",
        text: wordsToText(e.words),
        startSec: evStart,
        endSec: evEnd,
        words,
      });
    } else if (e.type === "replace") {
      const words = extractTimedWords(e.words, clock0, maxAudioSec);
      const firstWordTs = words ? (words.find((w) => w.startSec !== null)?.startSec ?? null) : null;
      out.push({
        type: "replace",
        text: wordsToText(e.words),
        startSec: firstWordTs !== null
          ? firstWordTs
          : normalizeWorkerAudioSec(extractNumField(e, START_TS_KEYS), clock0, maxAudioSec),
        words,
      });
    } else if (e.type === "partial") {
      const openText = wordsToText(e.open);
      const tailText = wordsToText(e.tail);
      const combined = [openText, tailText].filter(Boolean).join(" ").trim();
      const openTimed = extractTimedWords(e.open, clock0, maxAudioSec);
      const tailTimed = !openTimed ? extractTimedWords(e.tail, clock0, maxAudioSec) : null;
      const firstTimed = openTimed || tailTimed;
      const startSec = firstTimed
        ? (firstTimed.find((w) => w.startSec !== null)?.startSec ?? null)
        : normalizeWorkerAudioSec(extractNumField(e, START_TS_KEYS), clock0, maxAudioSec);
      out.push({ type: "partial", text: combined, startSec });
    } else if (e.type === "language") {
      out.push({ type: "language", text: "", language: e.lang });
    }
  }
  return out;
}

// Current TinyASR ABI (pinned revision) accepts exactly one language per session.
function createHandle(make, lang) {
  const l = putStr(lang), err = x.tinyasr_alloc(512);
  mem()[err] = 0;
  try {
    const h = make(l[0], err);
    if (!h) throw new Error(str(err) || "TinyASR: could not create session for " + lang);
    return h;
  } finally { free(l); x.tinyasr_dealloc(err, 512); }
}
function loadModel(buf, vad) {
  const a = put(new Uint8Array(buf)), v = put(new Uint8Array(vad)), err = x.tinyasr_alloc(512);
  mem()[err] = 0;
  try {
    const h = x.tinyasr_load(a[0], a[1], v[0], v[1], err, 512);
    if (!h) throw new Error(str(err) || "TinyASR model load failed");
    return h;
  } finally { free(a); free(v); x.tinyasr_dealloc(err, 512); }
}
function loadLid(buf) {
  const b = new Uint8Array(buf), p = x.tinylid_alloc(b.length);
  if (!p) throw new Error("TinyLID allocation failed");
  try { mem().set(b, p); lidHandle = x.tinylid_load(p, b.length); }
  finally { x.tinylid_dealloc(p, b.length); }
  if (!lidHandle) throw new Error("TinyLID model load failed");
  lidLanguages = Array.from({length: x.tinylid_num_languages(lidHandle)}, (_, i) => str(x.tinylid_language(lidHandle, i)));
}
function identify(pcm) {
  const allowed = AUTO_MODES[autoLang], n = lidLanguages.length;
  const a = x.tinylid_alloc(pcm.length * 4), o = x.tinylid_alloc(n * 4);
  if (!a || !o) { if (a) x.tinylid_dealloc(a, pcm.length * 4); if (o) x.tinylid_dealloc(o, n * 4); throw new Error("TinyLID allocation failed"); }
  try {
    new Float32Array(x.memory.buffer, a, pcm.length).set(pcm);
    const rc = x.tinylid_predict(lidHandle, a, pcm.length, 16000, 0, o);
    if (rc !== 0) throw new Error("TinyLID prediction failed: " + rc);
    const probs = new Float32Array(x.memory.buffer, o, n);
    const top = lidLanguages.map((lang, i) => ({lang, p: probs[i]})).sort((a,b) => b.p - a.p);
    const best = top.find(t => allowed.includes(t.lang));
    if (!best) throw new Error("TinyLID: requested languages unavailable");
    const uncertain = best.p < 0.4 || !allowed.includes(top[0].lang);
    const chosen = uncertain && autoLast && best.p < 0.25 ? autoLast : best.lang;
    if (!uncertain) autoLast = chosen;
    return {lang: chosen, confidence: probs[lidLanguages.indexOf(chosen)], uncertain, top: top[0].lang};
  } finally { x.tinylid_dealloc(a, pcm.length * 4); x.tinylid_dealloc(o, n * 4); }
}
function resetAuto() {
  autoParts = []; autoCount = 0; autoVoice = 0; autoQuiet = 0; autoStart = 0;
  autoPending = new Float32Array(0);
}
function frameRms(a) { let sum = 0; for (const v of a) sum += v*v; return Math.sqrt(sum / Math.max(a.length, 1)); }
function transcribeAutoBlock() {
  if (!autoCount) return [];
  const start = autoStart / 16000, duration = autoCount / 16000;
  const pcm = new Float32Array(autoCount);
  let off = 0; for (const part of autoParts) { pcm.set(part, off); off += part.length; }
  const spoken = autoVoice;
  autoParts = []; autoCount = 0; autoVoice = 0; autoQuiet = 0;
  if (spoken < 1600) return [];
  // TinyLID accepts at most 30 seconds; retain actual speech and brief pauses. Short clips are less reliable.
  const verdict = identify(pcm);
  let model = M;
  if (autoLang === "auto" && verdict.lang === "lt") model = extraModel;
  if (!model) throw new Error("Missing TinyASR language pack");
  const f = createHandle((l, err) => x.tinyasr_file_new(model, l, BEAM, err, 512), verdict.lang);
  const events = [{type:"language", text:"", language:verdict.lang, confidence:verdict.confidence, uncertain:verdict.uncertain}];
  const drain = () => {
    for (let r; (r = x.tinyasr_file_next(f));) {
      const raw = JSON.parse(str(r));
      const evs = parseEvents(JSON.stringify([{type:"commit",words:raw}]), 0, duration);
      for (const ev of evs) {
        if (!ev.text) continue;
        ev.startSec = start + (ev.startSec ?? 0);
        ev.endSec = start + (ev.endSec ?? duration);
        if (ev.words) for (const w of ev.words) {
          if (w.startSec !== null) w.startSec += start;
          if (w.endSec !== null) w.endSec += start;
        }
        events.push(ev);
      }
    }
  };
  try {
    for (let i=0; i<pcm.length; i+=80000) {
      const ch=pcm.subarray(i, Math.min(i+80000, pcm.length));
      withPcm(ch, p => x.tinyasr_file_push(f,p,ch.length)); drain();
    }
    x.tinyasr_file_finish(f); drain();
  } finally { x.tinyasr_file_free(f); }
  return events;
}
function pushAuto(pcm, flush = false) {
  const all = new Float32Array(autoPending.length + pcm.length);
  all.set(autoPending); all.set(pcm, autoPending.length);
  const begin = sessionPushedSamples - autoPending.length;
  sessionPushedSamples += pcm.length;
  const events=[];
  let pos=0;
  while (pos + 480 <= all.length || (flush && pos < all.length)) {
    const frame = all.slice(pos, Math.min(pos+480, all.length));
    if (!autoCount) autoStart = begin + pos;
    const voice = frameRms(frame) >= 0.009;
    autoParts.push(frame); autoCount += frame.length;
    if (voice) { autoVoice += frame.length; autoQuiet=0; } else autoQuiet += frame.length;
    pos += frame.length;
    // Preserve all voiced audio; skip extended leading silence, flush at pauses or bounded duration.
    if (autoVoice === 0 && autoCount >= 16000) {
      autoParts = []; autoCount = 0; autoQuiet=0;
    } else if ((autoVoice >= 1600 && autoQuiet >= 11200) || autoCount >= 16000*10) {
      events.push(...transcribeAutoBlock());
    }
  }
  autoPending=all.slice(pos);
  if (flush) events.push(...transcribeAutoBlock());
  return events;
}
function pushPcm(pcm) {
  if (autoLang) return pushAuto(pcm);
  sessionPushedSamples += pcm.length;
  const jsonStr = withPcm(pcm, p => str(x.tinyasr_session_push(S, p, pcm.length)));
  return parseEvents(jsonStr, sessionClock0, sessionPushedSamples / 16000);
}

function clearDirectQueue() {
  directQueue.length = 0;
  directQueuedSamples = 0;
  directDrainScheduled = false;
}

function flushDirectBatch() {
  if (!active || directQueue.length === 0) {
    clearDirectQueue();
    return;
  }
  let pcm;
  if (directQueue.length === 1) {
    pcm = directQueue.shift();
  } else {
    pcm = new Float32Array(directQueuedSamples);
    let offset = 0;
    for (let i = 0; i < directQueue.length; i++) {
      pcm.set(directQueue[i], offset);
      offset += directQueue[i].length;
    }
    directQueue.length = 0;
  }
  directQueuedSamples = 0;

  const events = pushPcm(pcm);
  if (events.length) {
    postMessage({ type: "push_result", events, ack: false });
  }
  lastDirectPushEnd = performance.now();
}

function detachAudioPort() {
  clearDirectQueue();
  if (audioPort) {
    try {
      audioPort.onmessage = null;
      audioPort.close();
    } catch { /* ignored */ }
    audioPort = null;
  }
}

self.onmessage = (msg) => {
  const m = msg.data;
  try {
    if (m.type === "attachAudioPort") {
      detachAudioPort();
      audioPort = m.port || null;
      if (audioPort) {
        audioPort.onmessage = (ev) => {
          try {
            const chunk = ev.data;
            if (!active || !(chunk instanceof Float32Array) || chunk.length === 0) return;
            if (!autoLang && directQueuedSamples + chunk.length > MAX_DIRECT_QUEUE_SAMPLES) {
              while (directQueue.length > 0 && directQueuedSamples + chunk.length > MAX_DIRECT_QUEUE_SAMPLES) {
                const dropped = directQueue.shift();
                directQueuedSamples -= dropped.length;
              }
            }
            directQueue.push(chunk);
            directQueuedSamples += chunk.length;
            if (!directDrainScheduled) {
              if (performance.now() - lastDirectPushEnd > 4) {
                flushDirectBatch();
              } else {
                directDrainScheduled = true;
                setTimeout(() => {
                  directDrainScheduled = false;
                  try { flushDirectBatch(); } catch (e) {
                    postMessage({ type: "error", message: e instanceof Error ? e.message : String(e) });
                  }
                }, 0);
              }
            }
          } catch (e) {
            postMessage({ type: "error", message: e instanceof Error ? e.message : String(e) });
          }
        };
        if (typeof audioPort.start === "function") audioPort.start();
      }
      return;
    } else if (m.type === "detachAudioPort") {
      if (active && directQueue.length) flushDirectBatch();
      detachAudioPort();
      return;
    } else if (m.type === "load") {
      detachAudioPort();
      pcmPtr = 0;
      pcmCap = 0;
      const mod = new WebAssembly.Module(m.wasm);
      x = new WebAssembly.Instance(mod, {
        env: { now: () => performance.now() / 1000 },
      }).exports;

      M = loadModel(m.model, m.vad);
      if (m.extra) extraModel = loadModel(m.extra, m.vad);
      if (m.lid) loadLid(m.lid);
      m.wasm = m.model = m.vad = m.extra = m.lid = null;

      postMessage({ type: "loaded" });
    } else if (m.type === "start") {
      if (!M) throw new Error("TinyASR model is not loaded.");
      clearDirectQueue();
      if (S) { x.tinyasr_session_free(S); S = 0; }
      autoLang = AUTO_MODES[m.lang] ? m.lang : null;
      autoLast = null;
      resetAuto();
      sessionPushedSamples = 0;
      sessionClock0 = 0;
      if (autoLang) {
        if (!lidHandle) throw new Error("TinyLID not loaded");
        if (!AUTO_MODES[autoLang].every(l => lidLanguages.includes(l))) throw new Error("TinyLID language missing");
      } else {
        S = createHandle((l, err) => x.tinyasr_session_new(M, l, x.tinyasr_clock(), BEAM, 0, err, 512), m.lang);
      }
      active = true;
      postMessage({ type: "started" });
    } else if (m.type === "push") {
      if (!active) {
        if (m.ack) postMessage({ type: "push_result", events: [], ack: true });
        return;
      }
      const pcm = m.pcm;
      const events = pushPcm(pcm);
      if (events.length || m.ack) {
        postMessage({ type: "push_result", events, ack: Boolean(m.ack) });
      }
    } else if (m.type === "stop") {
      let events = [];
      if (active && directQueue.length > 0) flushDirectBatch();
      if (autoLang) {
        events = pushAuto(new Float32Array(0), true);
      } else if (S) {
        const audioSecNow = sessionPushedSamples / 16000;
        const jsonStr = str(x.tinyasr_session_finish(S));
        events = parseEvents(jsonStr, sessionClock0, audioSecNow);
        x.tinyasr_session_free(S);
        S = 0;
      }
      active = false; autoLang = null; resetAuto();
      postMessage({ type: "stopped", events });
    }
  } catch (err) {
    postMessage({ type: "error", message: err instanceof Error ? err.message : String(err) });
  }
};
`;async function P(a,e,t,s){let r=[];for(let f of g(e)){let p=await a.getRecord(f.id);if(!p&&!t)throw Error("\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u0441\u043A\u0430\u0447\u0430\u0439\u0442\u0435 \u043C\u043E\u0434\u0435\u043B\u0438 \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 Local Dictation.");r.push(p?.data??await a.ensureAsset(f,s))}let[i,o,n,l,u]=r;return{wasm:i,vad:o,model:n,lid:l,extra:u}}var x=class{constructor(e,t){this.onEvents=e,this.onError=t;let s=URL.createObjectURL(new Blob([W],{type:"text/javascript"}));try{this.worker=new Worker(s)}finally{URL.revokeObjectURL(s)}this.worker.onmessage=({data:r})=>{if(r.type==="error"){this.fail(Error(r.message));return}if(r.events&&this.onEvents(r.events),this.pending?.type===r.type){let i=this.pending;this.pending=null,clearTimeout(i.timer),i.resolve()}},this.worker.onerror=r=>this.fail(Error(r.message||"\u0421\u0431\u043E\u0439 \u0434\u0432\u0438\u0436\u043A\u0430 TinyASR")),this.worker.onmessageerror=()=>this.fail(Error("\u041E\u0448\u0438\u0431\u043A\u0430 \u043E\u0431\u043C\u0435\u043D\u0430 \u0441 \u0434\u0432\u0438\u0436\u043A\u043E\u043C TinyASR"))}request(e,t,s=12e4){return this.closed||this.pending?Promise.reject(Error("\u0414\u0432\u0438\u0436\u043E\u043A \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D")):new Promise((r,i)=>{let o=setTimeout(()=>this.fail(Error("\u0414\u0432\u0438\u0436\u043E\u043A \u043D\u0435 \u043E\u0442\u0432\u0435\u0442\u0438\u043B \u0432\u043E\u0432\u0440\u0435\u043C\u044F")),s);this.pending={type:t,resolve:r,reject:i,timer:o};try{this.worker.postMessage(e)}catch(n){this.fail(n)}})}async start(e,t){await this.request({type:"load",...e},"loaded"),await this.request({type:"start",lang:t},"started")}push(e){this.closed||this.worker.postMessage({type:"push",pcm:e,ack:!1},[e.buffer])}stop(){return this.request({type:"stop"},"stopped")}fail(e){if(this.closed)return;let t=this.pending;this.pending=null,t?(clearTimeout(t.timer),t.reject(e)):this.onError(e)}close(){this.closed=!0,this.pending&&(clearTimeout(this.pending.timer),this.pending.reject(Error("\u0421\u0435\u0430\u043D\u0441 \u043E\u0442\u043C\u0435\u043D\u0451\u043D")),this.pending=null),this.worker.terminate()}};var V=`
class DictationInput extends AudioWorkletProcessor {
  constructor(){super();this.buf=new Float32Array(2048);this.n=0;this.done=false;
    this.port.onmessage=e=>{if(e.data==="flush"){this.done=true;this.send();this.port.postMessage("flushed");}};}
  send(){if(!this.n)return;const a=this.buf.slice(0,this.n);this.n=0;this.port.postMessage(a,[a.buffer]);}
  process(inputs){if(this.done)return false;const a=inputs[0]?.[0];if(a)for(const v of a){this.buf[this.n++]=v;if(this.n===this.buf.length)this.send();}return true;}
}
registerProcessor("local-dictation-input",DictationInput);`,M=class{constructor(e){this.rate=e,this.phase=0,this.sum=0,this.n=0}push(e){let t=[];for(let s of e)this.sum+=s,this.n++,this.phase+=16e3,this.phase>=this.rate&&(t.push(this.sum/this.n),this.sum=0,this.n=0,this.phase-=this.rate);return Float32Array.from(t)}flush(){let e=this.n?Float32Array.of(this.sum/this.n):new Float32Array;return this.n=0,this.sum=0,this.phase=0,e}},S=class{async start(e,t,s){if(!navigator.mediaDevices?.getUserMedia)throw Error("\u041C\u0438\u043A\u0440\u043E\u0444\u043E\u043D \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D.");if(this.stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:!1,noiseSuppression:!0,autoGainControl:!0},video:!1}),this.closed)throw this.stream.getTracks().forEach(r=>r.stop()),Error("\u0421\u0435\u0430\u043D\u0441 \u043E\u0442\u043C\u0435\u043D\u0451\u043D");try{let r=window.AudioContext||window.webkitAudioContext;if(this.ctx=new r,await this.ctx.resume(),this.closed)throw Error("\u0421\u0435\u0430\u043D\u0441 \u043E\u0442\u043C\u0435\u043D\u0451\u043D");this.resampler=new M(this.ctx.sampleRate),this.onPcm=e;let i=o=>{if(this.closed)return;let n=0;for(let u of o)n+=u*u;t(Math.sqrt(n/Math.max(o.length,1)));let l=this.resampler.push(o);l.length&&e(l)};if(this.source=this.ctx.createMediaStreamSource(this.stream),this.gain=this.ctx.createGain(),this.gain.gain.value=0,this.gain.connect(this.ctx.destination),this.ctx.audioWorklet&&typeof AudioWorkletNode<"u"){let o=URL.createObjectURL(new Blob([V],{type:"text/javascript"}));try{if(await this.ctx.audioWorklet.addModule(o),this.closed)throw Error("\u0421\u0435\u0430\u043D\u0441 \u043E\u0442\u043C\u0435\u043D\u0451\u043D");this.node=new AudioWorkletNode(this.ctx,"local-dictation-input"),this.isWorklet=!0,this.node.port.onmessage=n=>{n.data==="flushed"?this.flushAck?.():n.data instanceof Float32Array&&i(n.data)}}catch(n){if(this.closed)throw n;this.node=null}finally{URL.revokeObjectURL(o)}}this.node||(this.node=this.ctx.createScriptProcessor(2048,1,1),this.node.onaudioprocess=o=>i(o.inputBuffer.getChannelData(0))),this.node.connect(this.gain),this.source.connect(this.node);for(let o of this.stream.getAudioTracks())o.onended=()=>{!this.closed&&!this.stopping&&s(Error("\u041C\u0438\u043A\u0440\u043E\u0444\u043E\u043D \u043E\u0442\u043A\u043B\u044E\u0447\u0451\u043D"))}}catch(r){throw await this.close(),r}}async stop(){this.stopping=!0,this.isWorklet&&!this.closed&&await new Promise(t=>{let s=setTimeout(t,300);this.flushAck=()=>{clearTimeout(s),t()},this.node.port.postMessage("flush")});let e=this.resampler?.flush();e?.length&&this.onPcm(e),await this.close()}async close(){this.closed=!0;for(let e of this.stream?.getTracks()||[])e.onended=null,e.stop();for(let e of[this.source,this.node,this.gain])try{e?.disconnect()}catch{}this.node?.port&&(this.node.port.onmessage=null);try{await this.ctx?.close()}catch{}}};var $=(a,e)=>[a,e].filter(Boolean).join(" ").replace(/\s+([,.!?;:])/g,"$1").trim(),D=class{constructor(){this.text="",this.partial=""}add(e){for(let t of e)t.type==="commit"?(this.text=$(this.text,t.text),this.partial=""):t.type==="replace"?(this.text=t.text.trim(),this.partial=""):t.type==="partial"&&(this.partial=t.text)}},L=class{constructor(){this.history=Array(22).fill(0),this.peak=0}add(e){this.peak=Math.max(this.peak,Math.max(0,Number(e)||0))}tick(){return this.history.shift(),this.history.push(Math.min(7,Math.round(Math.sqrt(this.peak)*15))),this.peak=0,this.history.map(e=>"\u2581\u2582\u2583\u2584\u2585\u2586\u2587\u2588"[e]).join("")}},b=class{constructor(e){this.d=e,this.state="idle",this.serial=0}toggle(e,t){if(this.state==="recording")return this.stop();if(this.state==="preparing")return this.cancel();if(this.state==="idle")return this.start(e,t)}async start(e,t){this.state="preparing";let s=++this.serial;this.target=e,this.transcript=new D,this.meter=new L,this.d.status("preparing");try{let r=await this.d.assets(t);if(s!==this.serial)return;let i=this.d.engine(n=>{s===this.serial&&this.transcript.add(n)},n=>{s===this.serial&&this.fail(n)});if(this.engine=i,await i.start(r,t),s!==this.serial)return;let o=this.d.capture();if(this.capture=o,await o.start(n=>{s===this.serial&&i.push(n)},n=>{s===this.serial&&this.meter.add(n)},n=>{s===this.serial&&this.fail(n)}),s!==this.serial){await o.close();return}this.state="recording",this.started=Date.now(),this.d.status("recording",this.meter.tick(),0),this.timer=setInterval(()=>this.d.status("recording",this.meter.tick(),Math.floor((Date.now()-this.started)/1e3)),90)}catch(r){s===this.serial&&await this.fail(r)}}async stop(){if(this.state!=="recording")return;let e=this.serial;this.state="finalizing",clearInterval(this.timer),this.d.status("finalizing");try{if(await this.capture.stop(),e!==this.serial||(await this.engine.stop(),e!==this.serial))return;let t=this.transcript.text.trim();t?this.d.insert(this.target,t):this.d.message("\u0420\u0435\u0447\u044C \u043D\u0435 \u0440\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u043D\u0430."),await this.reset()}catch(t){e===this.serial&&await this.fail(t)}}async reset(){++this.serial,clearInterval(this.timer),this.state="closing";let e=this.engine,t=this.capture;this.engine=null,this.capture=null;try{e?.close()}catch{}try{await t?.close()}catch{}this.state="idle",this.d.status("idle")}async cancel(){await this.reset(),this.d.message("\u0414\u0438\u043A\u0442\u043E\u0432\u043A\u0430 \u043E\u0442\u043C\u0435\u043D\u0435\u043D\u0430.")}async fail(e){let t=this.transcript?.text?.trim();await this.reset(),t&&this.d.recover(t),this.d.message("\u0414\u0438\u043A\u0442\u043E\u0432\u043A\u0430: "+(e?.message||String(e)))}async dispose(){await this.reset()}};var A=class extends c.Modal{constructor(e,t){super(e),this.text=t}onOpen(){this.titleEl.setText("\u0420\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u043D\u043D\u044B\u0439 \u0442\u0435\u043A\u0441\u0442"),this.contentEl.createEl("p",{text:"\u0418\u0441\u0445\u043E\u0434\u043D\u0430\u044F \u0437\u0430\u043C\u0435\u0442\u043A\u0430 \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435 \u0430\u043A\u0442\u0438\u0432\u043D\u0430 \u0438\u043B\u0438 \u043F\u0440\u043E\u0438\u0437\u043E\u0448\u043B\u0430 \u043E\u0448\u0438\u0431\u043A\u0430. \u0421\u043A\u043E\u043F\u0438\u0440\u0443\u0439\u0442\u0435 \u0442\u0435\u043A\u0441\u0442."});let e=this.contentEl.createEl("textarea");e.value=this.text,e.rows=8,e.style.width="100%",e.readOnly=!0,new c.Setting(this.contentEl).addButton(t=>t.setButtonText("\u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C").onClick(async()=>{try{await navigator.clipboard.writeText(this.text),new c.Notice("\u0422\u0435\u043A\u0441\u0442 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D")}catch{e.focus(),e.select()}}))}},B=class extends c.PluginSettingTab{constructor(e,t){super(e,t),this.p=t}display(){let e=this.containerEl;e.empty(),e.createEl("h2",{text:"\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u0430\u044F \u0434\u0438\u043A\u0442\u043E\u0432\u043A\u0430"}),new c.Setting(e).setName("\u042F\u0437\u044B\u043A").addDropdown(r=>{for(let[i,o]of Object.entries(_))r.addOption(i,o);r.setValue(this.p.mode).onChange(async i=>{this.p.mode=i,await this.p.saveData({mode:i}),this.display()})});let t=e.createEl("p",{text:"\u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u043C\u043E\u0434\u0435\u043B\u0435\u0439\u2026"}),s=this.p.mode;Promise.all(g(s).map(r=>this.p.models.getRecord(r.id))).then(r=>{t.setText(r.every(Boolean)?"\u041C\u043E\u0434\u0435\u043B\u0438 \u0433\u043E\u0442\u043E\u0432\u044B. \u0418\u043D\u0442\u0435\u0440\u043D\u0435\u0442 \u0434\u043B\u044F \u0434\u0438\u043A\u0442\u043E\u0432\u043A\u0438 \u043D\u0435 \u043D\u0443\u0436\u0435\u043D.":"\u0414\u043B\u044F \u044D\u0442\u043E\u0433\u043E \u0440\u0435\u0436\u0438\u043C\u0430 \u043D\u0443\u0436\u043D\u043E \u043E\u0434\u0438\u043D \u0440\u0430\u0437 \u0441\u043A\u0430\u0447\u0430\u0442\u044C \u043C\u043E\u0434\u0435\u043B\u0438.")}).catch(()=>t.setText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u043A\u044D\u0448.")),new c.Setting(e).setName("\u041C\u043E\u0434\u0435\u043B\u0438").setDesc("\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430 \u0441 \u0440\u0435\u043F\u043E\u0437\u0438\u0442\u043E\u0440\u0438\u044F TinyASR. \u0413\u043E\u043B\u043E\u0441 \u0438 \u0442\u0435\u043A\u0441\u0442 \u043D\u0438\u043A\u0443\u0434\u0430 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u044F\u044E\u0442\u0441\u044F.").addButton(r=>r.setButtonText("\u0421\u043A\u0430\u0447\u0430\u0442\u044C").setCta().onClick(async()=>{r.setDisabled(!0);try{await P(this.p.models,s,!0,i=>t.setText(i.assetLabel+": "+i.percent+"%")),t.setText("\u041C\u043E\u0434\u0435\u043B\u0438 \u0433\u043E\u0442\u043E\u0432\u044B. \u0418\u043D\u0442\u0435\u0440\u043D\u0435\u0442 \u0434\u043B\u044F \u0434\u0438\u043A\u0442\u043E\u0432\u043A\u0438 \u043D\u0435 \u043D\u0443\u0436\u0435\u043D.")}catch(i){t.setText("\u041E\u0448\u0438\u0431\u043A\u0430 \u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0438: "+i.message)}finally{r.setDisabled(!1)}})),e.createEl("p",{text:"Android: \u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u2192 \u0418\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441 \u2192 \u041F\u0430\u043D\u0435\u043B\u044C \u0440\u0435\u0434\u0430\u043A\u0442\u043E\u0440\u0430. \u0414\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \u043A\u043E\u043C\u0430\u043D\u0434\u0443 Local Dictation: \u0414\u0438\u043A\u0442\u043E\u0432\u043A\u0430 \u2014 \u043D\u0430\u0447\u0430\u0442\u044C / \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C. \u041D\u0430 \u043A\u043E\u043C\u043F\u044C\u044E\u0442\u0435\u0440\u0435 \u043C\u043E\u0436\u043D\u043E \u043D\u0430\u0437\u043D\u0430\u0447\u0438\u0442\u044C \u0433\u043E\u0440\u044F\u0447\u0443\u044E \u043A\u043B\u0430\u0432\u0438\u0448\u0443."})}},v=class extends c.Plugin{async onload(){let e=await this.loadData();this.mode=Object.prototype.hasOwnProperty.call(_,e?.mode)?e.mode:"auto",this.models=new y,this.session=new b({assets:t=>P(this.models,t,!1),engine:(t,s)=>new x(t,s),capture:()=>new S,status:(t,s,r)=>this.showStatus(t,s,r),message:t=>new c.Notice(t,5e3),insert:(t,s)=>this.insert(t,s),recover:t=>new A(this.app,t).open()}),this.addCommand({id:"dictate",name:"\u0414\u0438\u043A\u0442\u043E\u0432\u043A\u0430 \u2014 \u043D\u0430\u0447\u0430\u0442\u044C / \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C",icon:"mic",editorCallback:(t,s)=>{let r=s.file?.path;r&&this.session.toggle({editor:t,path:r},this.mode)}}),this.addSettingTab(new B(this.app,this))}showStatus(e,t,s){if(e==="idle"){this.notice?.hide(),this.notice=null;return}let r=String(Math.floor((s||0)/60)).padStart(2,"0")+":"+String((s||0)%60).padStart(2,"0"),i=e==="preparing"?"\u0414\u0438\u043A\u0442\u043E\u0432\u043A\u0430: \u043F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u043A\u0430\u2026":e==="finalizing"?"\u0420\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u0432\u0430\u043D\u0438\u0435\u2026":"\u{1F534} "+r+"  "+t;this.notice?this.notice.setMessage(i):this.notice=new c.Notice(i,0)}insert(e,t){let s=this.app.workspace.getActiveViewOfType(c.MarkdownView);if(s?.file?.path!==e.path||s.editor!==e.editor){new A(this.app,t).open();return}let r=e.editor,i=r.getCursor("to"),o=r.getLine(i.line),n=o.slice(0,i.ch),l=o.slice(i.ch),u=n&&!/\s$/.test(n)&&!/^\s*[#>*+-]$/.test(n)&&!/^[.,!?;:]/.test(t)?" ":"",f=l&&!/^\s|^[.,!?;:)]/.test(l)?" ":"";r.replaceRange(u+t+f,i),r.setCursor({line:i.line,ch:i.ch+u.length+t.length+f.length})}onunload(){this.session?.dispose(),this.notice?.hide(),this.notice=null}};
/*! For license information please see main.js.LEGAL.txt */
