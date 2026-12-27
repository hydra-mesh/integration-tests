import { createSpeechFusion } from "@hydra-mesh/audio-fusion";
import { loadDataset } from "@hydra-mesh/benchmark-data";
type PCM = Float32Array;
const rate = 16000;
function scale(pcm: PCM, level: number) {
  const rms = Math.sqrt(pcm.reduce((s, x) => s + x * x, 0) / pcm.length);
  return Float32Array.from(pcm, (x) => x * (level / rms));
}
function join(...parts: PCM[]) {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
/** Insert once, with guard silence only between nonempty pieces. */
export function insert(a: PCM, b: PCM, at: number, gapMs: number) {
  if (
    !Number.isInteger(at) ||
    at < 0 ||
    at > a.length ||
    !Number.isInteger(gapMs) ||
    gapMs < 0
  )
    throw Error("splice bounds");
  if (!b.length) return a.slice();
  const gap = new Float32Array(gapMs * 16);
  return join(
    a.subarray(0, at),
    at ? gap : new Float32Array(),
    b,
    at < a.length ? gap : new Float32Array(),
    a.subarray(at),
  );
}
/** Lowest 40 ms energy in the next 600 ms, at 10 ms resolution. */
export function quiet(a: PCM, start: number) {
  let best = start,
    cost = Infinity;
  for (let i = start; i <= Math.min(a.length - 320, start + 9600); i += 160) {
    let e = 0;
    for (let j = i - 320; j < i + 320; j++) e += a[j] * a[j];
    if (e < cost) {
      best = i;
      cost = e;
    }
  }
  return best;
}
/** Mix each dry voice into both mics with a 2 ms delayed leak. */
function capture(a: PCM, b: PCM, start: number) {
  const n = Math.max(a.length, b.length + start) + 32;
  const tracks = [new Float64Array(n), new Float64Array(n)];
  for (const [k, v] of [a, b].entries())
    for (let j = 0; j < v.length; j++) {
      const t = (k ? start : 0) + j;
      tracks[k][t] += v[j];
      tracks[1 - k][t + 32] += 0.2 * v[j];
    }
  return tracks.map((track, k) =>
    Float32Array.from(track, (x) =>
      Math.min(1, Math.max(-1, x * (k ? 10 ** (-6 / 20) : 1))),
    ),
  );
}
/** Combined blocks go once to the main lane. Copy only actual splits to the second lane. */
function render(tracks: PCM[], mode: "mixed" | "mask" | "hybrid") {
  const engine = createSpeechFusion(
    mode === "mixed"
      ? {}
      : { output: "separated", separation: mode, inputGainDb: { "1": 6 } },
  );
  const n = tracks[0].length,
    main = new Float32Array(n),
    side = new Float32Array(n);
  let first = n,
    last = 0,
    splitSamples = 0;
  try {
    for (const id of ["0", "1"]) engine.addSource(id, 16000);
    for (let i = 0; i < n + 2880; i += 320) {
      tracks.forEach((v, k) => {
        if (i >= n) return;
        const pcm = new Float32Array(320);
        pcm.set(v.subarray(i, i + 320));
        engine.pushFrame({ id: String(k), time: i / 16, seq: i / 320, pcm });
      });
      const block = engine.pull(i / 16),
        at = block.time * 16;
      if (at !== i - 2880) throw Error("clock");
      if (at < 0) continue;
      for (const { focus, pcm } of block.channels) {
        const slice = pcm.subarray(0, n - at);
        if (focus === "1") {
          first = Math.min(first, at);
          last = at + slice.length;
          splitSamples += slice.length;
          side.set(slice, at);
        } else main.set(slice, at);
      }
    }
  } finally {
    engine.stop();
  }
  return { main, side, first, last, splitSamples };
}

/** Generate the fixed development grid. Only PCM and language travel to Whisper. */
export async function* scenes() {
  const [speech, lines] = await Promise.all(
    ["fleurs-smoke", "tabletop-lines"].map((id) =>
      loadDataset(id, { offline: true, version: "1.0.0" }),
    ),
  );
  for (const language of ["nl", "en"]) {
    const clips = speech.cases.filter((c) => c.language === language);
    for (const [index, line] of [
      [0, ""],
      [2, language === "nl" ? "turn" : "attack"],
      [3, language === "nl" ? "result" : "attack"],
    ] as const) {
      const left = clips[index],
        right = line ? lines.cases.find((c) => c.id === line)! : clips[1];
      const a = scale(left.tracks[0].pcm, 0.065),
        b = scale(right.tracks[0].pcm, 0.032);
      const start = line ? Math.round((a.length * 0.35) / 320) * 320 : 8000,
        end = start + b.length;
      const tracks = capture(a, b, start),
        n = tracks[0].length;
      const mask = render(tracks, "mask"),
        hybrid = render(tracks, "hybrid");
      const paths: Record<string, PCM[]> = {
        mixed: [render(tracks, "mixed").main],
      };
      const positions: Record<string, number> = {};
      // Fixed activity bounds isolate the effect of packaging from detection.
      // Shared blocks outside splits stay in the main lane even inside the slot.
      for (const [name, main, side] of [
        ["dry", a, b],
        ["raw", tracks[0], tracks[1].slice(start, end)],
        ["mask", mask.main, mask.side.slice(start, end)],
        ["hybrid", hybrid.main, hybrid.side.slice(start, end)],
      ] as const) {
        const cut = line ? quiet(main, end) : main.length;
        positions[name] = cut;
        paths[name + "-separate"] = [main, side];
        for (const gap of [0, 100, 250, 500])
          paths[name + "-" + gap] = [insert(main, side, cut, gap)];
        paths[name + "-end"] = [insert(main, side, main.length, 100)];
        if (line) paths[name + "-immediate"] = [insert(main, side, end, 100)];
        else paths[name + "-reverse"] = [insert(main, side, 0, 100)];
      }
      // No activity oracle here. Preserve all detected secondary samples once.
      const detected = mask.side.slice(mask.first, mask.last);
      const cut = line ? quiet(mask.main, Math.max(320, mask.last)) : n;
      positions.detected = cut;
      paths["detected-separate"] = detected.length
        ? [mask.main, detected]
        : [mask.main];
      for (const gap of [0, 100, 250, 500])
        paths["detected-" + gap] = [insert(mask.main, detected, cut, gap)];
      paths["raw-full"] = [tracks[0], tracks[1]];
      paths["raw-detected"] = [
        insert(tracks[0], tracks[1].slice(mask.first, mask.last), cut, 100),
      ];
      yield {
        id: language + "-" + index,
        language,
        ids: [left.id, right.id],
        a: left.reference!,
        b: right.reference!,
        start,
        end,
        n,
        positions,
        split: mask.splitSamples,
        first: mask.first,
        last: mask.last,
        paths,
      };
    }
  }
}
