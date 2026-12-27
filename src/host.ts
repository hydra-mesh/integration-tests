import { createServer } from "node:http";
import {
  readFileSync,
  createReadStream,
  existsSync,
  mkdirSync,
  statSync,
} from "node:fs";
import { dirname, basename } from "node:path";
import { stripTypeScriptTypes } from "node:module";
import { execFileSync } from "node:child_process";
import { hash } from "./data.ts";
export const transcription = "a891f583470084638c1050cd9057136f9eeac2f9";
export function host(model: string) {
  const tiny = model === "tiny",
    folder = tiny ? "model" : "turbo";
  const revision = tiny
    ? "5332fcc35e32a33b86612b9a57a89be7906102b1"
    : "360ebcde2559d60bb474678be3c1de9ef347d01a";
  const repo = tiny
    ? "Xenova/whisper-tiny"
    : "onnx-community/whisper-large-v3-turbo";
  const files = new Map<string, string>();
  for (const line of readFileSync("assets.sha256", "utf8").trim().split("\n")) {
    const [digest, path] = line.split("  ");
    if (!path.includes("/" + folder + "/") && !path.endsWith(".js")) continue;
    const name = basename(path),
      remote =
        repo +
        "/resolve/" +
        revision +
        "/" +
        (name.endsWith(".onnx") ? "onnx/" : "") +
        name;
    mkdirSync(dirname(path), { recursive: true });
    if (!existsSync(path) || hash(readFileSync(path)) !== digest) {
      const url =
        name === "worker.js"
          ? `https://raw.githubusercontent.com/hydra-mesh/transcription/${transcription}/bench/worker.js`
          : "https://huggingface.co/" + remote;
      execFileSync("curl", ["-fsSL", "--retry", "2", url, "-o", path]);
      if (hash(readFileSync(path)) !== digest) throw Error("digest");
    }
    files.set("/" + remote, path);
    files.set("/" + remote.replace(revision, "main"), path);
  }
  let worker = readFileSync(".cache/worker.js", "utf8")
    .replace("'https://huggingface.co/'", "self.location.origin+'/'")
    .replace("let infer", "let audit; let infer")
    .replace("await pipe(pcm, {", "await pipe(pcm, audit = {")
    .replace("{ value, webnn, ms", "{ value, audit, webnn, ms");
  if (tiny)
    worker = worker
      .replace(/const id = .+/, `const id = '${repo}'`)
      .replace("3b6257ad5e67aa523c7c07f4fea04d445eecc4a6", revision);
  const js = new Map([
    ["/worker.js", worker],
    ["/browser.js", readFileSync("src/browser.js", "utf8")],
    [
      "/fuse.js",
      stripTypeScriptTypes(readFileSync("src/fuse.ts", "utf8")).replace(
        "@hydra-mesh/audio-fusion",
        "./index.js",
      ),
    ],
  ]);
  for (const name of ["index", "speech", "hybrid"])
    files.set(
      "/" + name + ".js",
      "node_modules/@hydra-mesh/audio-fusion/dist/" + name + ".js",
    );
  files.set(
    "/profiler.js",
    "node_modules/@hydra-mesh/device-profiler/dist/index.js",
  );
  files.set(
    "/transformers.min.js",
    "node_modules/@huggingface/transformers/dist/transformers.min.js",
  );
  const server = createServer((req, res) => {
    const path = req.url!;
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
    res.setHeader(
      "Content-Type",
      path === "/"
        ? "text/html"
        : path.endsWith("js")
          ? "text/javascript"
          : path.endsWith("wasm")
            ? "application/wasm"
            : path.endsWith("json")
              ? "application/json"
              : "application/octet-stream",
    );
    if (path === "/")
      return res.end('<script type="module" src="/browser.js"></script>');
    if (js.has(path)) return res.end(js.get(path));
    const file =
      files.get(path) ??
      (/^\/ort-[\w.-]+\.(mjs|wasm)$/.test(path)
        ? "node_modules/onnxruntime-web/dist" + path
        : null);
    if (!file || !existsSync(file)) {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader("Content-Length", statSync(file).size);
    createReadStream(file).pipe(res);
  });
  return { server, revision };
}
