import { fuse } from "./fuse.js";
import { speechSettings } from "./speech.js";
import { profileDevice } from "./profiler.js";
const now = () => performance.now();
let worker,
  settings,
  tracks,
  language,
  cache = new Map();
function request(payload) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("timeout")), 240000);
    worker.onerror = () => {
      clearTimeout(timer);
      reject(Error("worker"));
    };
    worker.onmessage = ({ data }) => {
      if (data.progress !== undefined) return;
      clearTimeout(timer);
      if (data.error) reject(Error("adapter " + data.error.slice(0, 120)));
      else resolve(data);
    };
    worker.postMessage(payload);
  });
}
window.api = {
  async start({ model, timestamps }) {
    worker?.terminate();
    worker = new Worker("./worker.js", { type: "module" });
    settings = {
      engine: "transformers",
      model,
      device: "wasm",
      threads: 1,
      dtype: "q8",
      decoding: timestamps ? "segments" : "plain",
    };
    const { value, ms } = await request(settings);
    if (value.provider !== "WASM") throw Error("unsupported");
    return { ...value, ms, settings };
  },
  input(data) {
    tracks = data.tracks;
    language = data.language;
  },
  async profile() {
    const p = await profileDevice({ gpu: false, storage: false });
    return { cpu: p.cpu.status, simd: p.cpu.value?.wasmSimd?.status ?? null };
  },
  async measure({ key, plan, effect, cacheEnabled, paced }) {
    const { windowMs, overlapMs, timestamps } = plan.decoder;
    const audioFusion = speechSettings(plan.audioFusion);
    const begin = now();
    const hit = cacheEnabled && cache.has(key);
    const pcm = hit ? cache.get(key) : fuse(tracks, plan.audioFusion, effect);
    if (cacheEnabled && !hit) cache.set(key, pcm);
    const fusionMs = now() - begin;
    let text = [],
      busy = fusionMs,
      peakBacklogMs = 0,
      backlog = [],
      lags = [],
      windows = [];
    const delay = audioFusion.latencyMs + 20;
    for (let at = 0; at < pcm.length; at += (windowMs - overlapMs) * 16) {
      const end = Math.min(at + windowMs * 16, pcm.length);
      if (paced)
        await new Promise((r) =>
          setTimeout(r, Math.max(0, begin + end / 16 + delay - now())),
        );
      const t = now();
      const r = await request({ pcm: pcm.slice(at, end), language });
      busy += now() - t;
      if (
        r.audit?.return_timestamps !== timestamps ||
        r.audit.language !== language
      )
        throw Error("ignored");
      text.push(r.value);
      windows.push({ startSample: at, endSample: end, ms: r.ms });
      if (paced) {
        peakBacklogMs = Math.max(
          peakBacklogMs,
          Math.min(pcm.length / 16, now() - begin) -
            (windows.at(-2)?.endSample ?? 0) / 16,
        );
        lags.push(now() - begin - end / 16);
        backlog.push(
          Math.max(0, Math.min(pcm.length / 16, now() - begin) - end / 16),
        );
      }
      if (end === pcm.length) break;
    }
    return {
      peakBacklogMs: paced ? peakBacklogMs : null,
      text: text.join(" "),
      audioFusion,
      hit,
      windows,
      samples: pcm.length,
      fusionMs,
      rtf: cacheEnabled ? null : (busy * 16) / pcm.length,
      backlogMs: paced ? backlog : null,
      p95WindowLagMs: paced
        ? lags.sort((a, b) => a - b)[Math.ceil(0.95 * lags.length) - 1]
        : null,
      p95CommitMs: null,
    };
  },
};
