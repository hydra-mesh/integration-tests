import { fuse, blocks, windows as spans } from "./fuse.js";
import { resolveSpeechOptions } from "./index.js";
import { profileDevice } from "./profiler.js";
const now = () => performance.now();
const transcripts = new Map();
let worker,
  settings,
  tracks,
  language,
  cache = new Map();
function request(payload) {
  return new Promise((resolve, reject) => {
    const target = worker;
    if (!target) return reject(Error("worker unavailable"));
    const timer = setTimeout(() => fail(Error("timeout")), 600000);
    function detach() {
      clearTimeout(timer);
      target.onmessage = target.onerror = target.onmessageerror = null;
    }
    // The adapter does not tag replies. Never reuse a worker that might
    // still deliver an earlier target's transcript.
    function fail(error) {
      detach();
      target.terminate();
      if (worker === target) worker = undefined;
      reject(error);
    }
    target.onerror = () => fail(Error("worker"));
    target.onmessageerror = () => fail(Error("worker messageerror"));
    target.onmessage = ({ data }) => {
      if (data?.progress !== undefined) return;
      if (data?.error)
        return fail(Error("adapter " + String(data.error).slice(0, 120)));
      if (data?.value === undefined) return fail(Error("invalid worker reply"));
      detach();
      resolve(data);
    };
    try {
      target.postMessage(payload);
    } catch (error) {
      fail(error);
    }
  });
}
window.api = {
  async start({ model, timestamps }) {
    worker?.terminate();
    transcripts.clear();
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
    const audioFusion = plan.control
      ? null
      : resolveSpeechOptions(plan.audioFusion);
    const begin = now();
    const hit = cacheEnabled && cache.has(key);
    let pcm,
      fusionMs = 0,
      busy = 0,
      peakBacklogMs = 0,
      feedSlipMs = 0;
    const text = [],
      backlog = [],
      lags = [],
      windows = [];
    let queue = Promise.resolve(),
      failure;
    async function decode({ at, end }) {
      const t = now();
      const input = pcm.slice(at, end);
      // Only quality runs may share identical decodes, never profiling or paced runs.
      const pcmHash = cacheEnabled
        ? Array.from(
            new Uint8Array(await crypto.subtle.digest("SHA-256", input)),
            (byte) => byte.toString(16).padStart(2, "0"),
          ).join("")
        : null;
      const identity = JSON.stringify([pcmHash, language, plan.decoder]);
      const reused = cacheEnabled && transcripts.has(identity);
      const r = reused
        ? transcripts.get(identity)
        : await request({ pcm: input, language, timestamps });
      busy += now() - t;
      if (
        r.audit?.return_timestamps !== timestamps ||
        r.audit.language !== language
      )
        throw Error("ignored");
      if (cacheEnabled && !reused) {
        if (transcripts.size >= 256)
          transcripts.delete(transcripts.keys().next().value);
        transcripts.set(identity, r);
      }
      text.push(r.value);
      windows.push({
        startSample: at,
        endSample: end,
        ms: reused ? null : r.ms,
        pcmHash,
        reused,
        audit: r.audit,
      });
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
    }
    if (!paced) {
      pcm = hit ? cache.get(key) : fuse(tracks, plan.audioFusion, effect);
      if (cacheEnabled && !hit) cache.set(key, pcm);
      fusionMs = now() - begin;
      for (const span of spans(pcm.length, windowMs, overlapMs))
        await decode(span);
    } else {
      // The decoder worker may lag while the main thread continues to feed microphones.
      const source = blocks(tracks, plan.audioFusion, effect);
      let pending,
        index = 0;
      for (let due = begin + 20; ; due += 20) {
        await new Promise((resolve) =>
          setTimeout(resolve, Math.max(0, due - now())),
        );
        if (failure) throw failure;
        const tick = now();
        feedSlipMs = Math.max(feedSlipMs, tick - due);
        const step = source.next();
        if (step.done) throw Error("early drain");
        pcm = step.value.pcm;
        pending ??= spans(pcm.length, windowMs, overlapMs);
        while (
          index < pending.length &&
          pending[index].end <= step.value.written
        ) {
          const span = pending[index++];
          queue = queue
            .then(() => (failure ? undefined : decode(span)))
            .catch((e) => {
              failure = e;
            });
        }
        fusionMs += now() - tick;
        if (step.value.written === pcm.length) {
          source.next();
          break;
        }
      }
      await queue;
      if (failure) throw failure;
    }
    busy += fusionMs;
    return {
      maxFeedSlipMs: paced ? feedSlipMs : null,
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
