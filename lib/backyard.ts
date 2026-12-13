// Loops completed by every starter at the Taipei Backyard Ultra, one entry per edition.
// Every number is read from the official RaceResult results page for that edition
// (my.raceresult.com/<raceResultId>/results): the LOOPs column for each runner who started.
// Names are not stored, except the winner shown on the results page.
import { z } from "zod";
import raw from "@/data/backyard-ultra.json";

export const backyardRaceSchema = z
  .object({
    id: z.string().regex(/^\d{4}$/),
    name: z.string().min(1),
    start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    loopKm: z.number().positive(),
    raceResultId: z.string().regex(/^\d+$/),
    resultsPage: z.string().regex(/^[a-z0-9-]+$/),
    eventPage: z.string().regex(/^[a-z0-9-]+$/).optional(),
    winner: z.object({ name: z.string().min(1), loops: z.number().int().positive() }).strict(),
    didNotStart: z.number().int().nonnegative(),
    // Loops each starter completed, highest first.
    loopsPerStarter: z.array(z.number().int().nonnegative()).min(2),
  })
  .strict();

export type BackyardRace = z.infer<typeof backyardRaceSchema>;

export function loadBackyardRaces(): BackyardRace[] {
  const races = z.array(backyardRaceSchema).parse(raw);
  for (const r of races) {
    const laps = r.loopsPerStarter;
    for (let i = 1; i < laps.length; i++) {
      if (laps[i] > laps[i - 1]) throw new Error(`data/backyard-ultra.json: ${r.id} loops must be highest first`);
    }
    if (laps[0] !== r.winner.loops) throw new Error(`data/backyard-ultra.json: ${r.id} winner loops don't match the data`);
    // In a backyard ultra only the winner completes the final loop.
    if (laps[1] >= laps[0]) throw new Error(`data/backyard-ultra.json: ${r.id} has more than one runner on the final loop`);
  }
  return races;
}

/** How many starters completed at least `loop` loops, for loop = 0..winner's loops. */
export function survivors(race: BackyardRace): number[] {
  const out: number[] = [];
  for (let loop = 0; loop <= race.winner.loops; loop++) {
    out.push(race.loopsPerStarter.filter((n) => n >= loop).length);
  }
  return out;
}
