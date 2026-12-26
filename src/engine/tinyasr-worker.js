export const WORKER_SCRIPT = `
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
const MAX_DIRECT_QUEUE_SAMPLES = 24000; // 1.5s latency ceiling — preserves short Persian syllables under CPU spikes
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
    .replace(/\\s+([.,!?;:،؛؟])/g, "$1")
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
`;
