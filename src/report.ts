import { writeFileSync, renameSync } from "node:fs";
import { summary, type score } from "./score.ts";
export type Row = {
  key: string;
  language: string;
  focus?: number;
  results: Record<
    string,
    ReturnType<typeof score> & {
      rtf: number | null;
      exclusive?: { hits: number; total: number };
    }
  >;
};
export function checkpoint(path: string, data: object) {
  writeFileSync(path + ".tmp", JSON.stringify(data, null, 2) + "\n", {
    mode: 0o600,
  });
  renameSync(path + ".tmp", path);
}
export function comparison(rows: Row[]) {
  return summary(rows);
}
export function calibration(predicted: number, actual: number) {
  const error = predicted - actual;
  return {
    predicted,
    actual,
    error,
    absolute: Math.abs(error),
    falseRealtime: predicted <= 1 && actual > 1,
  };
}
