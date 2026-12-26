var _=Object.defineProperty;var Q=Object.getOwnPropertyDescriptor;var j=Object.getOwnPropertyNames;var O=Object.prototype.hasOwnProperty;var U=(c,t)=>{for(var e in t)_(c,e,{get:t[e],enumerable:!0})},I=(c,t,e,r)=>{if(t&&typeof t=="object"||typeof t=="function")for(let s of j(t))!O.call(c,s)&&s!==e&&_(c,s,{get:()=>t[s],enumerable:!(r=Q(t,s))||r.enumerable});return c};var H=c=>I(_({},"__esModule",{value:!0}),c);var Y={};U(Y,{default:()=>k});module.exports=H(Y);var p=require("obsidian");var N="avak-local-assets-v1";var w="assets",y="https://raw.githubusercontent.com/dkaraush/tinyasr/39021c5372df3d311c9968583c60331e03ab097b",g={lid:{id:"tinylid.bin",label:"TinyLID",url:`${y}/models/tinylid.bin.gz`,gzipped:!0,approxBytes:39e5},"lt-lv":{id:"lt-lv.tzf",label:"\u041B\u0438\u0442\u043E\u0432\u0441\u043A\u0438\u0439",url:`${y}/models/lt-lv.tzf.gz`,gzipped:!0,approxBytes:37e6},wasm:{id:"tinyasr.wasm",label:"TinyASR",url:`${y}/web/tinyasr.wasm`,gzipped:!1,approxBytes:15e5},vad:{id:"silero_vad.onnx",label:"Silero VAD",url:`${y}/models/silero_vad.onnx.gz`,gzipped:!0,approxBytes:18e5},"en-ru-uk":{id:"en-ru-uk.tzf",label:"\u0420\u0443\u0441\u0441\u043A\u0438\u0439 / \u0430\u043D\u0433\u043B\u0438\u0439\u0441\u043A\u0438\u0439",url:`${y}/models/en-ru-uk.tzf.gz`,gzipped:!0,approxBytes:335e5}},M={auto:"en-ru-uk","ru-en":"en-ru-uk",ru:"en-ru-uk",en:"en-ru-uk",lt:"lt-lv"},P={auto:"\u0410\u0432\u0442\u043E (\u0440\u0443\u0441\u0441\u043A\u0438\u0439 / \u0430\u043D\u0433\u043B\u0438\u0439\u0441\u043A\u0438\u0439 / \u043B\u0438\u0442\u043E\u0432\u0441\u043A\u0438\u0439)","ru-en":"\u0420\u0443\u0441\u0441\u043A\u0438\u0439 + \u0430\u043D\u0433\u043B\u0438\u0439\u0441\u043A\u0438\u0439 (\u0430\u0432\u0442\u043E)",ru:"\u0420\u0443\u0441\u0441\u043A\u0438\u0439",en:"\u0410\u043D\u0433\u043B\u0438\u0439\u0441\u043A\u0438\u0439",lt:"\u041B\u0438\u0442\u043E\u0432\u0441\u043A\u0438\u0439"};function x(c){return[g.wasm,g.vad,g[M[c]],...["auto","ru-en"].includes(c)?[g.lid]:[],...c==="auto"?[g["lt-lv"]]:[]]}var q={"tinyasr.wasm":"feaf674f85b66ff80243397f3c10f103d5eef92ffae277490601ea45af2eb0e7","en-ru-uk.tzf":"5215d4e6c90b9c119f1267862d83833ba5b6ea9c28c5df4ebefe4265e26f2f53","lt-lv.tzf":"908d833e27a77289c20ff114b9567e45836d33eb7b79af037df649906b7d6991","silero_vad.onnx":"4f4fd094f7d05a852d037c5c190c91fd2c0b87047f4f788da63ad7322e7fbc13","tinylid.bin":"3c5a84e8ef21c8245f07a9fe1f3ea2c0bf1366b2a2db7ecc26668d491ecf8e79"},S=class{constructor(){this.activeDownloads=new Map}openDb(){return new Promise((t,e)=>{let r=indexedDB.open(N,1);r.onupgradeneeded=()=>{let s=r.result;s.objectStoreNames.contains(w)||s.createObjectStore(w,{keyPath:"id"})},r.onsuccess=()=>t(r.result),r.onerror=()=>e(r.error||new Error("Failed to open IndexedDB"))})}async ensureCoreAssets(t){let[e,r]=await Promise.all([this.ensureAsset(g.wasm,t),this.ensureAsset(g.vad,t)]);return{wasm:e,vad:r}}getModelDescriptor(t){let e=M[t];if(!e||!g[e])throw new Error(`No offline speech model is configured for: ${t}`);return g[e]}async ensureLanguageModel(t,e){return this.ensureAsset(this.getModelDescriptor(t),e)}async getAssetStatus(){let t=Object.values(g),e=await Promise.all(t.map(r=>this.getRecord(r.id)));return t.map((r,s)=>({...r,cached:!!e[s],sizeBytes:e[s]?.sizeBytes||0}))}async deleteAsset(t){let e=await this.openDb();return new Promise((r,s)=>{let i=e.transaction(w,"readwrite");i.objectStore(w).delete(t),i.oncomplete=()=>{e.close(),r()},i.onerror=()=>{e.close(),s(i.error||new Error("Failed to delete cached asset"))}})}async deleteAllAssets(){let t=await this.openDb();return new Promise((e,r)=>{let s=t.transaction(w,"readwrite");s.objectStore(w).clear(),s.oncomplete=()=>{t.close(),e()},s.onerror=()=>{t.close(),r(s.error||new Error("Failed to clear IndexedDB"))}})}async ensureAsset(t,e){let r=await this.getRecord(t.id);if(r)return r.data;let s=this.activeDownloads.get(t.id);if(s)return s;let i=this.downloadAndStore(t,e).finally(()=>{this.activeDownloads.delete(t.id)});return this.activeDownloads.set(t.id,i),i}async downloadAndStore(t,e){let r=await fetch(t.url,{credentials:"omit",referrerPolicy:"no-referrer"});if(!r.ok)throw new Error(`Failed to download ${t.label} (HTTP ${r.status}).`);let s=r.headers.get("content-length"),i=s?parseInt(s,10):t.approxBytes,n;if(r.body){let l=r.body.getReader(),a=[],d=0;for(;;){let{done:m,value:u}=await l.read();if(m)break;if(u&&(a.push(u),d+=u.byteLength,e)){let F=i>0?Math.min(100,Math.round(d/i*100)):0;e({assetLabel:t.label,loadedBytes:d,totalBytes:i,percent:F})}}n=new Uint8Array(d);let f=0;for(let m of a)n.set(m,f),f+=m.byteLength}else n=new Uint8Array(await r.arrayBuffer()),e&&e({assetLabel:t.label,loadedBytes:n.byteLength,totalBytes:n.byteLength,percent:100});let o=q[t.id];if(o&&globalThis.crypto?.subtle){let l=await crypto.subtle.digest("SHA-256",n);if(Array.from(new Uint8Array(l),d=>d.toString(16).padStart(2,"0")).join("")!==o)throw new Error(`SHA-256 mismatch: ${t.label}`)}let h=t.gzipped?await this.gunzip(n):n.buffer;return await this.saveRecord({id:t.id,sizeBytes:h.byteLength,savedAt:Date.now(),data:h}),h}async gunzip(t){if(typeof DecompressionStream>"u")throw new Error("DecompressionStream('gzip') is not supported in this WebView.");let e=new Uint8Array(t),r=new Blob([e.buffer]).stream().pipeThrough(new DecompressionStream("gzip"));return await new Response(r).arrayBuffer()}async getRecord(t){let e=await this.openDb();return new Promise((r,s)=>{let n=e.transaction(w,"readonly").objectStore(w).get(t);n.onsuccess=()=>{e.close(),r(n.result||null)},n.onerror=()=>{e.close(),s(n.error||new Error("Failed to read asset from IndexedDB"))}})}async saveRecord(t){let e=await this.openDb();return new Promise((r,s)=>{let i=e.transaction(w,"readwrite");i.objectStore(w).put(t),i.oncomplete=()=>{e.close(),r()},i.onerror=()=>{e.close(),s(i.error||new Error("Failed to save asset to IndexedDB"))}})}};var W=`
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
`;async function D(c,t,e,r){let s=[];for(let a of x(t)){let d=await c.getRecord(a.id);if(!d&&!e)throw Error("\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u0441\u043A\u0430\u0447\u0430\u0439\u0442\u0435 \u043C\u043E\u0434\u0435\u043B\u0438 \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 Local Dictation.");s.push(d?.data??await c.ensureAsset(a,r))}let[i,n,o,h,l]=s;return{wasm:i,vad:n,model:o,lid:h,extra:l}}var b=class{constructor(t,e){this.onEvents=t,this.onError=e;let r=URL.createObjectURL(new Blob([W],{type:"text/javascript"}));try{this.worker=new Worker(r)}finally{URL.revokeObjectURL(r)}this.worker.onmessage=({data:s})=>{if(s.type==="error"){this.fail(Error(s.message));return}if(s.events&&this.onEvents(s.events),this.pending?.type===s.type){let i=this.pending;this.pending=null,clearTimeout(i.timer),i.resolve()}},this.worker.onerror=s=>this.fail(Error(s.message||"\u0421\u0431\u043E\u0439 \u0434\u0432\u0438\u0436\u043A\u0430 TinyASR")),this.worker.onmessageerror=()=>this.fail(Error("\u041E\u0448\u0438\u0431\u043A\u0430 \u043E\u0431\u043C\u0435\u043D\u0430 \u0441 \u0434\u0432\u0438\u0436\u043A\u043E\u043C TinyASR"))}request(t,e,r=12e4){return this.closed||this.pending?Promise.reject(Error("\u0414\u0432\u0438\u0436\u043E\u043A \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D")):new Promise((s,i)=>{let n=setTimeout(()=>this.fail(Error("\u0414\u0432\u0438\u0436\u043E\u043A \u043D\u0435 \u043E\u0442\u0432\u0435\u0442\u0438\u043B \u0432\u043E\u0432\u0440\u0435\u043C\u044F")),r);this.pending={type:e,resolve:s,reject:i,timer:n};try{this.worker.postMessage(t)}catch(o){this.fail(o)}})}async start(t,e){await this.request({type:"load",...t},"loaded"),await this.request({type:"start",lang:e},"started")}push(t){this.closed||this.worker.postMessage({type:"push",pcm:t,ack:!1},[t.buffer])}stop(){return this.request({type:"stop"},"stopped")}fail(t){if(this.closed)return;let e=this.pending;this.pending=null,e?(clearTimeout(e.timer),e.reject(t)):this.onError(t)}close(){this.closed=!0,this.pending&&(clearTimeout(this.pending.timer),this.pending.reject(Error("\u0421\u0435\u0430\u043D\u0441 \u043E\u0442\u043C\u0435\u043D\u0451\u043D")),this.pending=null),this.worker.terminate()}};var $=`
class DictationInput extends AudioWorkletProcessor {
  constructor(){super();this.buf=new Float32Array(2048);this.n=0;this.done=false;
    this.port.onmessage=e=>{if(e.data==="flush"){this.done=true;this.send();this.port.postMessage("flushed");}};}
  send(){if(!this.n)return;const a=this.buf.slice(0,this.n);this.n=0;this.port.postMessage(a,[a.buffer]);}
  process(inputs){if(this.done)return false;const a=inputs[0]?.[0];if(a)for(const v of a){this.buf[this.n++]=v;if(this.n===this.buf.length)this.send();}return true;}
}
registerProcessor("local-dictation-input",DictationInput);`,L=class{constructor(t){this.rate=t,this.phase=0,this.sum=0,this.n=0}push(t){let e=[];for(let r of t)this.sum+=r,this.n++,this.phase+=16e3,this.phase>=this.rate&&(e.push(this.sum/this.n),this.sum=0,this.n=0,this.phase-=this.rate);return Float32Array.from(e)}flush(){let t=this.n?Float32Array.of(this.sum/this.n):new Float32Array;return this.n=0,this.sum=0,this.phase=0,t}},v=class{async start(t,e,r){if(!navigator.mediaDevices?.getUserMedia)throw Error("\u041C\u0438\u043A\u0440\u043E\u0444\u043E\u043D \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D.");if(this.stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:!1,noiseSuppression:!0,autoGainControl:!0},video:!1}),this.closed)throw this.stream.getTracks().forEach(s=>s.stop()),Error("\u0421\u0435\u0430\u043D\u0441 \u043E\u0442\u043C\u0435\u043D\u0451\u043D");try{let s=window.AudioContext||window.webkitAudioContext;if(this.ctx=new s,await this.ctx.resume(),this.closed)throw Error("\u0421\u0435\u0430\u043D\u0441 \u043E\u0442\u043C\u0435\u043D\u0451\u043D");this.resampler=new L(this.ctx.sampleRate),this.onPcm=t;let i=n=>{if(this.closed)return;let o=0;for(let l of n)o+=l*l;e(Math.sqrt(o/Math.max(n.length,1)));let h=this.resampler.push(n);h.length&&t(h)};if(this.source=this.ctx.createMediaStreamSource(this.stream),this.gain=this.ctx.createGain(),this.gain.gain.value=0,this.gain.connect(this.ctx.destination),this.ctx.audioWorklet&&typeof AudioWorkletNode<"u"){let n=URL.createObjectURL(new Blob([$],{type:"text/javascript"}));try{if(await this.ctx.audioWorklet.addModule(n),this.closed)throw Error("\u0421\u0435\u0430\u043D\u0441 \u043E\u0442\u043C\u0435\u043D\u0451\u043D");this.node=new AudioWorkletNode(this.ctx,"local-dictation-input"),this.isWorklet=!0,this.node.port.onmessage=o=>{o.data==="flushed"?this.flushAck?.():o.data instanceof Float32Array&&i(o.data)}}catch(o){if(this.closed)throw o;this.node=null}finally{URL.revokeObjectURL(n)}}this.node||(this.node=this.ctx.createScriptProcessor(2048,1,1),this.node.onaudioprocess=n=>i(n.inputBuffer.getChannelData(0))),this.node.connect(this.gain),this.source.connect(this.node);for(let n of this.stream.getAudioTracks())n.onended=()=>{!this.closed&&!this.stopping&&r(Error("\u041C\u0438\u043A\u0440\u043E\u0444\u043E\u043D \u043E\u0442\u043A\u043B\u044E\u0447\u0451\u043D"))}}catch(s){throw await this.close(),s}}async stop(){this.stopping=!0,this.isWorklet&&!this.closed&&await new Promise(e=>{let r=setTimeout(e,300);this.flushAck=()=>{clearTimeout(r),e()},this.node.port.postMessage("flush")});let t=this.resampler?.flush();t?.length&&this.onPcm(t),await this.close()}async close(){this.closed=!0;for(let t of this.stream?.getTracks()||[])t.onended=null,t.stop();for(let t of[this.source,this.node,this.gain])try{t?.disconnect()}catch{}this.node?.port&&(this.node.port.onmessage=null);try{await this.ctx?.close()}catch{}}};function z(c){let t=c.reduce((a,d)=>a+d.length,0),e=new Float32Array(t),r=0;for(let a of c)e.set(a,r),r+=a.length;let s=[],i=0;for(let a=0;a<e.length;a+=320){let d=0,f=Math.min(a+320,e.length);for(let m=a;m<f;m++){let u=Number.isFinite(e[m])?e[m]:0;e[m]=u,d+=u*u,i=Math.max(i,Math.abs(u))}s.push(Math.sqrt(d/(f-a)))}s.sort((a,d)=>a-d);let n=a=>s[Math.floor((s.length-1)*a)]||0,o=n(.95),h=n(.2),l=o>=15e-5&&(o>h*1.6||o>=.012)?Math.max(1,Math.min(64,.065/o)):1;if(l>1)for(let a=0;a<e.length;a++)e[a]=Math.max(-1,Math.min(1,e[a]*l));return{pcm:e,seconds:t/16e3,peak:i,high:o,gain:l}}var K=(c,t)=>[c,t].filter(Boolean).join(" ").replace(/\s+([,.!?;:])/g,"$1").trim(),B=class{constructor(){this.text="",this.partial=""}add(t){for(let e of t)e.type==="commit"?(this.text=K(this.text,e.text),this.partial=""):e.type==="replace"?(this.text=e.text.trim(),this.partial=""):e.type==="partial"&&(this.partial=e.text)}},R=class{constructor(){this.history=Array(22).fill(0),this.peak=0}add(t){this.peak=Math.max(this.peak,Math.max(0,Number(t)||0))}tick(){return this.history.shift(),this.history.push(Math.max(0,Math.min(7,Math.round((20*Math.log10(Math.max(1e-8,this.peak))+65)/50*7)))),this.peak=0,[...this.history]}},A=class{constructor(t){this.d=t,this.state="idle",this.serial=0}toggle(t,e){if(this.state==="recording")return this.stop();if(this.state==="preparing")return this.cancel();if(this.state==="idle")return this.start(t,e)}async start(t,e){this.state="preparing";let r=++this.serial;this.target=t,this.parts=[],this.samples=0,this.transcript=new B,this.meter=new R,this.d.status("preparing");try{let s=await this.d.assets(e);if(r!==this.serial)return;let i=this.d.engine(o=>{r===this.serial&&this.transcript.add(o)},o=>{r===this.serial&&this.fail(o)});if(this.engine=i,await i.start(s,e),r!==this.serial)return;let n=this.d.capture();if(this.capture=n,await n.start(o=>{r===this.serial&&(this.parts.push(o),this.samples+=o.length,this.samples>=16e3*600&&this.state==="recording"&&this.stop())},o=>{r===this.serial&&this.meter.add(o)},o=>{r===this.serial&&this.fail(o)}),r!==this.serial){await n.close();return}this.state="recording",this.started=Date.now(),this.d.status("recording",this.meter.tick(),0),this.timer=setInterval(()=>this.d.status("recording",this.meter.tick(),Math.floor((Date.now()-this.started)/1e3)),90)}catch(s){r===this.serial&&await this.fail(s)}}async stop(){if(this.state!=="recording")return;let t=this.serial;this.state="finalizing",clearInterval(this.timer),this.d.status("finalizing");try{if(await this.capture.stop(),t!==this.serial)return;let e=z(this.parts);if(this.parts=[],e.seconds<.25||e.peak<15e-5){this.d.message("\u041C\u0438\u043A\u0440\u043E\u0444\u043E\u043D \u043D\u0435 \u043F\u0435\u0440\u0435\u0434\u0430\u043B \u0434\u043E\u0441\u0442\u0430\u0442\u043E\u0447\u043D\u044B\u0439 \u0430\u0443\u0434\u0438\u043E\u0441\u0438\u0433\u043D\u0430\u043B ("+e.seconds.toFixed(1)+" \u0441)."),await this.reset();return}for(let s=0;s<e.pcm.length;s+=8e3)this.engine.push(e.pcm.slice(s,s+8e3));if(await this.engine.stop(),t!==this.serial)return;let r=this.transcript.text.trim();r?this.d.insert(this.target,r):this.d.message("\u0420\u0435\u0447\u044C \u043D\u0435 \u0440\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u043D\u0430. \u0417\u0430\u043F\u0438\u0441\u044C: "+e.seconds.toFixed(1)+" \u0441, \u0443\u0440\u043E\u0432\u0435\u043D\u044C "+Math.round(20*Math.log10(Math.max(e.high,1e-8)))+" \u0434\u0411FS, \u0443\u0441\u0438\u043B\u0435\u043D\u0438\u0435 \xD7"+e.gain.toFixed(1)+"."),await this.reset()}catch(e){t===this.serial&&await this.fail(e)}}async reset(){++this.serial,clearInterval(this.timer),this.state="closing";let t=this.engine,e=this.capture;this.engine=null,this.capture=null,this.parts=[];try{t?.close()}catch{}try{await e?.close()}catch{}this.state="idle",this.d.status("idle")}async cancel(){await this.reset(),this.d.message("\u0414\u0438\u043A\u0442\u043E\u0432\u043A\u0430 \u043E\u0442\u043C\u0435\u043D\u0435\u043D\u0430.")}async fail(t){let e=this.transcript?.text?.trim();await this.reset(),e&&this.d.recover(e),this.d.message("\u0414\u0438\u043A\u0442\u043E\u0432\u043A\u0430: "+(t?.message||String(t)))}async dispose(){await this.reset()}};var T=class{constructor(t,e){this.Notice=t,this.stop=e}show(t,e=[],r=0){if(t==="idle"){this.hide();return}if(!this.notice||!this.root?.isConnected){this.hide();let i=document.createDocumentFragment(),n=document.createElement("div");n.className="ld-indicator",n.setAttribute("role","status");let o=document.createElement("span");o.className="ld-dot",o.setAttribute("aria-hidden","true");let h=document.createElement("span");h.className="ld-time";let l=document.createElement("span");l.className="ld-wave",l.setAttribute("aria-hidden","true");let a=Array.from({length:22},()=>{let u=document.createElement("i");return l.append(u),u}),d=document.createElement("span");d.className="ld-label";let f=document.createElement("button");f.type="button",f.className="ld-stop",f.setAttribute("aria-label","\u041E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0437\u0430\u043F\u0438\u0441\u044C"),f.title="\u041E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0437\u0430\u043F\u0438\u0441\u044C";let m=document.createElement("span");m.className="ld-square",f.append(m),f.addEventListener("pointerdown",u=>{u.preventDefault(),u.stopPropagation()}),f.addEventListener("click",u=>{u.preventDefault(),u.stopPropagation(),this.stop()}),n.addEventListener("click",u=>u.stopPropagation()),n.append(o,h,l,d,f),i.append(n),this.notice=new this.Notice(i,0),this.notice.containerEl?.classList.add("ld-notice"),this.notice.messageEl?.classList.add("ld-notice-message"),Object.assign(this,{root:n,dot:o,time:h,meters:l,bars:a,label:d,button:f})}let s=t==="recording";this.root.classList.toggle("ld-active",s),this.dot.hidden=!s,this.time.hidden=!s,this.meters.hidden=!s,this.label.hidden=s,this.button.hidden=!s,this.time.textContent=String(Math.floor(r/60)).padStart(2,"0")+":"+String(r%60).padStart(2,"0"),this.label.textContent=t==="preparing"?"\u041F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u043A\u0430 \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D\u0430\u2026":"\u0420\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u0432\u0430\u043D\u0438\u0435\u2026",s&&this.bars.forEach((i,n)=>i.style.height=3+(e[n]||0)*3.6+"px")}hide(){this.notice?.hide(),this.notice=null,this.root=null}};var E=class extends p.Modal{constructor(t,e){super(t),this.text=e}onOpen(){this.titleEl.setText("\u0420\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u043D\u043D\u044B\u0439 \u0442\u0435\u043A\u0441\u0442"),this.contentEl.createEl("p",{text:"\u0418\u0441\u0445\u043E\u0434\u043D\u0430\u044F \u0437\u0430\u043C\u0435\u0442\u043A\u0430 \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435 \u0430\u043A\u0442\u0438\u0432\u043D\u0430 \u0438\u043B\u0438 \u043F\u0440\u043E\u0438\u0437\u043E\u0448\u043B\u0430 \u043E\u0448\u0438\u0431\u043A\u0430. \u0421\u043A\u043E\u043F\u0438\u0440\u0443\u0439\u0442\u0435 \u0442\u0435\u043A\u0441\u0442."});let t=this.contentEl.createEl("textarea");t.value=this.text,t.rows=8,t.style.width="100%",t.readOnly=!0,new p.Setting(this.contentEl).addButton(e=>e.setButtonText("\u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C").onClick(async()=>{try{await navigator.clipboard.writeText(this.text),new p.Notice("\u0422\u0435\u043A\u0441\u0442 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D")}catch{t.focus(),t.select()}}))}},C=class extends p.PluginSettingTab{constructor(t,e){super(t,e),this.p=e}display(){let t=this.containerEl;t.empty(),t.createEl("h2",{text:"\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u0430\u044F \u0434\u0438\u043A\u0442\u043E\u0432\u043A\u0430"}),new p.Setting(t).setName("\u042F\u0437\u044B\u043A").addDropdown(s=>{for(let[i,n]of Object.entries(P))s.addOption(i,n);s.setValue(this.p.mode).onChange(async i=>{this.p.mode=i,await this.p.saveData({mode:i}),this.display()})});let e=t.createEl("p",{text:"\u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u043C\u043E\u0434\u0435\u043B\u0435\u0439\u2026"}),r=this.p.mode;Promise.all(x(r).map(s=>this.p.models.getRecord(s.id))).then(s=>{e.setText(s.every(Boolean)?"\u041C\u043E\u0434\u0435\u043B\u0438 \u0433\u043E\u0442\u043E\u0432\u044B. \u0418\u043D\u0442\u0435\u0440\u043D\u0435\u0442 \u0434\u043B\u044F \u0434\u0438\u043A\u0442\u043E\u0432\u043A\u0438 \u043D\u0435 \u043D\u0443\u0436\u0435\u043D.":"\u0414\u043B\u044F \u044D\u0442\u043E\u0433\u043E \u0440\u0435\u0436\u0438\u043C\u0430 \u043D\u0443\u0436\u043D\u043E \u043E\u0434\u0438\u043D \u0440\u0430\u0437 \u0441\u043A\u0430\u0447\u0430\u0442\u044C \u043C\u043E\u0434\u0435\u043B\u0438.")}).catch(()=>e.setText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u043A\u044D\u0448.")),new p.Setting(t).setName("\u041C\u043E\u0434\u0435\u043B\u0438").setDesc("\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430 \u0441 \u0440\u0435\u043F\u043E\u0437\u0438\u0442\u043E\u0440\u0438\u044F TinyASR. \u0413\u043E\u043B\u043E\u0441 \u0438 \u0442\u0435\u043A\u0441\u0442 \u043D\u0438\u043A\u0443\u0434\u0430 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u044F\u044E\u0442\u0441\u044F.").addButton(s=>s.setButtonText("\u0421\u043A\u0430\u0447\u0430\u0442\u044C").setCta().onClick(async()=>{s.setDisabled(!0);try{await D(this.p.models,r,!0,i=>e.setText(i.assetLabel+": "+i.percent+"%")),e.setText("\u041C\u043E\u0434\u0435\u043B\u0438 \u0433\u043E\u0442\u043E\u0432\u044B. \u0418\u043D\u0442\u0435\u0440\u043D\u0435\u0442 \u0434\u043B\u044F \u0434\u0438\u043A\u0442\u043E\u0432\u043A\u0438 \u043D\u0435 \u043D\u0443\u0436\u0435\u043D.")}catch(i){e.setText("\u041E\u0448\u0438\u0431\u043A\u0430 \u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0438: "+i.message)}finally{s.setDisabled(!1)}})),t.createEl("p",{text:"Android: \u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u2192 \u0418\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441 \u2192 \u041F\u0430\u043D\u0435\u043B\u044C \u0440\u0435\u0434\u0430\u043A\u0442\u043E\u0440\u0430. \u0414\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \u043A\u043E\u043C\u0430\u043D\u0434\u0443 Local Dictation: \u0414\u0438\u043A\u0442\u043E\u0432\u043A\u0430 \u2014 \u043D\u0430\u0447\u0430\u0442\u044C / \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C. \u041D\u0430 \u043A\u043E\u043C\u043F\u044C\u044E\u0442\u0435\u0440\u0435 \u043C\u043E\u0436\u043D\u043E \u043D\u0430\u0437\u043D\u0430\u0447\u0438\u0442\u044C \u0433\u043E\u0440\u044F\u0447\u0443\u044E \u043A\u043B\u0430\u0432\u0438\u0448\u0443."})}},k=class extends p.Plugin{async onload(){let t=await this.loadData();this.mode=Object.prototype.hasOwnProperty.call(P,t?.mode)?t.mode:"auto",this.models=new S,this.indicator=new T(p.Notice,()=>this.session.stop()),this.session=new A({assets:e=>D(this.models,e,!1),engine:(e,r)=>new b(e,r),capture:()=>new v,status:(e,r,s)=>this.showStatus(e,r,s),message:e=>new p.Notice(e,5e3),insert:(e,r)=>this.insert(e,r),recover:e=>new E(this.app,e).open()}),this.addCommand({id:"dictate",name:"\u0414\u0438\u043A\u0442\u043E\u0432\u043A\u0430 \u2014 \u043D\u0430\u0447\u0430\u0442\u044C / \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C",icon:"mic",editorCallback:(e,r)=>{let s=r.file?.path;s&&this.session.toggle({editor:e,path:s},this.mode)}}),this.addSettingTab(new C(this.app,this))}showStatus(t,e,r){this.indicator.show(t,e,r)}insert(t,e){let r=this.app.workspace.getActiveViewOfType(p.MarkdownView);if(r?.file?.path!==t.path||r.editor!==t.editor){new E(this.app,e).open();return}let s=t.editor,i=s.getCursor("to"),n=s.getLine(i.line),o=n.slice(0,i.ch),h=n.slice(i.ch),l=o&&!/\s$/.test(o)&&!/^\s*[#>*+-]$/.test(o)&&!/^[.,!?;:]/.test(e)?" ":"",a=h&&!/^\s|^[.,!?;:)]/.test(h)?" ":"";s.replaceRange(l+e+a,i),s.setCursor({line:i.line,ch:i.ch+l.length+e.length+a.length})}onunload(){this.session?.dispose(),this.indicator?.hide()}};
/*! For license information please see main.js.LEGAL.txt */
