export const normalize = (s: string) =>
  s
    .normalize("NFC")
    .toLowerCase()
    .match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
export function edits(a: string[], b: string[]) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => ({
    s: 0,
    d: 0,
    i,
    e: i,
  }));
  for (const x of a) {
    const prev = row;
    row = [{ ...prev[0], d: prev[0].d + 1, e: prev[0].e + 1 }];
    for (const [j, y] of b.entries()) {
      const sub = prev[j],
        del = prev[j + 1],
        ins = row[j];
      row.push(
        x === y
          ? sub
          : sub.e <= Math.min(del.e, ins.e)
            ? { ...sub, s: sub.s + 1, e: sub.e + 1 }
            : del.e <= ins.e
              ? { ...del, d: del.d + 1, e: del.e + 1 }
              : { ...ins, i: ins.i + 1, e: ins.e + 1 },
      );
    }
  }
  const last = row.at(-1)!;
  return {
    ...last,
    n: a.length,
    rate: a.length ? (100 * last.e) / a.length : null,
  };
}
export function score(ref: string | null, out: string) {
  const a = normalize(ref ?? ""),
    b = normalize(out);
  return {
    outputWords: b.length,
    words: ref === null ? null : edits(a, b),
    chars: ref === null ? null : edits([...a.join("")], [...b.join("")]),
  };
}
export const cells = ["A", "B", "C", "D"];
export function summary(
  rows: {
    language: string;
    results: Record<string, ReturnType<typeof score> | undefined>;
  }[],
) {
  const languages = ["nl", "en"].map((language) => {
    const all = rows.filter((r) => r.language === language);
    const pairs = all.filter((r) => cells.every((k) => r.results[k]?.words?.n));
    const totals = cells.map((k) =>
      pairs.reduce(
        (v, r) => {
          const w = r.results[k]!.words!;
          return { e: v.e + w.e, n: v.n + w.n };
        },
        { e: 0, n: 0 },
      ),
    );
    return {
      language,
      total: all.length,
      paired: pairs.length,
      excluded: all.length - pairs.length,
      totals,
      wer: totals.map((t) => (t.n ? (100 * t.e) / t.n : null)),
    };
  });
  function stats(wer: (number | null)[]) {
    if (wer.includes(null)) return { wer, delta: null, interaction: null };
    const [a, b, c, d] = wer as number[];
    return { wer, delta: d - a, interaction: d - b - (c - a) };
  }
  return [
    ...languages.map((l) => ({ ...l, ...stats(l.wer) })),
    {
      language: "macro",
      ...stats(
        cells.map((_, i) =>
          languages.every((l) => l.paired)
            ? (languages[0].wer[i]! + languages[1].wer[i]!) / 2
            : null,
        ),
      ),
    },
  ];
}
