export const DB_NAME = "avak-local-assets-v1";

export const DB_VERSION = 1;

export const STORE_NAME = "assets";

export const REPO_RAW = "https://raw.githubusercontent.com/dkaraush/tinyasr/39021c5372df3d311c9968583c60331e03ab097b";

export const TINYASR_ASSETS = {
  lid: { id: "tinylid.bin", label: "TinyLID", url: `${REPO_RAW}/models/tinylid.bin.gz`, gzipped: true, approxBytes: 3900000 },
  "lt-lv": { id: "lt-lv.tzf", label: "Литовский", url: `${REPO_RAW}/models/lt-lv.tzf.gz`, gzipped: true, approxBytes: 37000000 },
  wasm: { id: "tinyasr.wasm", label: "TinyASR", url: `${REPO_RAW}/web/tinyasr.wasm`, gzipped: false, approxBytes: 1500000 },
  vad: { id: "silero_vad.onnx", label: "Silero VAD", url: `${REPO_RAW}/models/silero_vad.onnx.gz`, gzipped: true, approxBytes: 1800000 },
  "en-ru-uk": { id: "en-ru-uk.tzf", label: "Русский / английский", url: `${REPO_RAW}/models/en-ru-uk.tzf.gz`, gzipped: true, approxBytes: 33500000 },
};
export const LANGUAGE_MODEL_MAP = {auto:"en-ru-uk","ru-en":"en-ru-uk",ru:"en-ru-uk",en:"en-ru-uk",lt:"lt-lv"};
export const LABELS={auto:"Авто (русский / английский / литовский)","ru-en":"Русский + английский (авто)",ru:"Русский",en:"Английский",lt:"Литовский"};
export function descriptors(mode) {
  return [TINYASR_ASSETS.wasm,TINYASR_ASSETS.vad,TINYASR_ASSETS[LANGUAGE_MODEL_MAP[mode]],
    ...(["auto","ru-en"].includes(mode)?[TINYASR_ASSETS.lid]:[]),
    ...(mode==="auto"?[TINYASR_ASSETS["lt-lv"]]:[])];
}
