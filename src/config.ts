import { z } from "zod";
const fusion = z.strictObject({
  suppression: z.number().min(0).max(1).optional(),
  latencyMs: z.int().min(0).max(2000).multipleOf(20).optional(),
});
const decoder = z.strictObject({
  timestamps: z.boolean().optional(),
  windowMs: z.int().min(1000).max(30000).optional(),
  overlapMs: z.int().nonnegative().optional(),
});
const overrides = {
  audioFusion: fusion.default({}),
  transcription: decoder.default({}),
};
export const config = z
  .strictObject({
    dataset: z.strictObject({
      id: z.string().regex(/^[\w.-]+$/),
      version: z.string().regex(/^[\w.-]+$/),
      commit: z
        .string()
        .regex(/^[0-9a-f]{40}$/)
        .nullable(),
      sha256: z.string().regex(/^[0-9a-f]{64}$/),
    }),
    split: z.enum(["smoke", "tuning", "evaluation"]).default("smoke"),
    perLanguage: z.int().positive().optional(),
    backend: z.literal("wasm").default("wasm"),
    model: z.enum(["tiny", "large-v3-turbo"]).default("tiny"),
    ...overrides,
    profiler: z
      .strictObject({ budgets: z.array(z.int().positive()).default([]) })
      .prefault({}),
    matrix: z
      .array(
        z.strictObject({
          gain: z.number().min(0).default(1),
          noise: z.number().min(0).max(1).default(0),
          secondTrack: z.boolean().default(false),
          audioFusion: fusion.optional(),
          transcription: decoder.optional(),
        }),
      )
      .min(1)
      .prefault([{}]),
    cache: z.boolean().default(false),
    paced: z.boolean().default(false),
  })
  .refine(
    (c) =>
      !(
        (c.cache && c.paced) ||
        ((c.cache || c.paced) && c.profiler.budgets.length)
      ),
  );
export type Config = z.infer<typeof config>;
export function plan(c: Config, m: Config["matrix"][number], cell: string) {
  const audioFusion = "BD".includes(cell)
    ? { ...c.audioFusion, ...m.audioFusion }
    : {};
  const transcription = "CD".includes(cell)
    ? { ...c.transcription, ...m.transcription }
    : {};
  const decoder = {
    timestamps: false,
    windowMs: 30000,
    overlapMs: 0,
    ...transcription,
  };
  if (decoder.overlapMs >= decoder.windowMs) throw Error("unsupported");
  return { audioFusion, transcription, decoder };
}
