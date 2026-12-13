// Pure planning logic for the race fuel planner. No React here, so it is easy to test.
// Carb bands follow Jeukendrup (2014); the caffeine ceiling uses the low end of the
// ISSN position stand (Guest et al., 2021). Both are cited on the planner page.
import type { Product } from "./products";

export type Experience = "new" | "practiced";

export type CarbBand = { perHour: number; label: string };

/** Grams of carbohydrate per hour for a race of `hours`. */
export function carbBand(hours: number, experience: Experience): CarbBand {
  if (hours < 0.75) return { perHour: 0, label: "Under 45 minutes, most runners race well without eating anything." };
  if (hours < 1.25)
    return { perHour: 0, label: "Around an hour, food is optional. A few sips of sports drink or one gel is plenty." };
  if (hours < 2) return { perHour: 30, label: "For 1 to 2 hours, research points to about 30 g of carbs an hour." };
  if (hours < 2.5)
    return experience === "new"
      ? { perHour: 45, label: "For 2 to 2.5 hours, up to 60 g an hour helps. We start you at 45 g while your gut adapts." }
      : { perHour: 60, label: "For 2 to 2.5 hours, research points to about 60 g of carbs an hour." };
  return experience === "new"
    ? { perHour: 60, label: "Past 2.5 hours, trained runners take up to 90 g an hour. 60 g is a safer start if you haven't practiced fueling." }
    : { perHour: 90, label: "Past 2.5 hours, up to 90 g an hour, from a glucose and fructose mix, works for runners who have practiced it." };
}

/** Low end of the 3 to 6 mg per kg range studied for performance. */
export const CAFFEINE_MG_PER_KG = 3;

export type Dose = { minute: number; km: number; items: Product[] };

export type Plan = {
  hours: number;
  band: CarbBand;
  targetCarbs: number;
  doses: Dose[];
  carbs: number;
  sodium: number;
  sodiumUnknown: number;
  caffeine: number;
  caffeineUnknown: number;
  caffeineLimit: number;
  caffeineDoses: number;
};

const FIRST_MIN = 20;
const LAST_BUFFER_MIN = 15;

export function packsNeeded(targetCarbs: number, carbsPerPack: number) {
  if (targetCarbs <= 0) return 0;
  return Math.max(1, Math.round(targetCarbs / carbsPerPack));
}

/** Evenly spaced minutes from 20 minutes in to 15 minutes before the finish. */
export function doseMinutes(count: number, totalMin: number): number[] {
  if (count <= 0) return [];
  const last = Math.max(FIRST_MIN, totalMin - LAST_BUFFER_MIN);
  if (count === 1) return [Math.round(Math.min(Math.max(FIRST_MIN, totalMin / 2), last))];
  const step = (last - FIRST_MIN) / (count - 1);
  return Array.from({ length: count }, (_, i) => Math.round(FIRST_MIN + i * step));
}

export function buildPlan(opts: {
  distanceKm: number;
  totalMin: number;
  weightKg: number;
  experience: Experience;
  main: Product;
  caffeine?: Product;
}): Plan {
  const { distanceKm, totalMin, weightKg, experience, main, caffeine } = opts;
  const hours = totalMin / 60;
  const band = carbBand(hours, experience);
  const targetCarbs = Math.round(band.perHour * hours);
  const count = packsNeeded(targetCarbs, main.carbsG ?? 0);
  const minutes = doseMinutes(count, totalMin);
  const doses: Dose[] = minutes.map((minute) => ({
    minute,
    km: Math.round((distanceKm * minute) / totalMin * 10) / 10,
    items: [main],
  }));

  const caffeineLimit = Math.round(CAFFEINE_MG_PER_KG * weightKg);
  let caffeineDoses = 0;
  if (caffeine && caffeine.caffeineMg && doses.length > 0) {
    // Caffeine goes in the second half of the race, latest doses first.
    const mainCaffeine = (main.caffeineMg ?? 0) * doses.length;
    const room = Math.max(0, caffeineLimit - mainCaffeine);
    const secondHalf = doses.filter((d) => d.minute >= totalMin / 2);
    const fits = Math.min(Math.floor(room / caffeine.caffeineMg), secondHalf.length);
    const isFood = (caffeine.carbsG ?? 0) >= 15;
    for (const d of secondHalf.slice(secondHalf.length - fits)) {
      // A caffeinated gel takes the place of the planned gel; a caffeine shot goes with it.
      d.items = isFood ? [caffeine] : [...d.items, caffeine];
      caffeineDoses++;
    }
  }

  let carbs = 0, sodium = 0, sodiumUnknown = 0, caff = 0, caffeineUnknown = 0;
  for (const d of doses)
    for (const p of d.items) {
      carbs += p.carbsG ?? 0;
      if (p.sodiumMg == null) sodiumUnknown++;
      else sodium += p.sodiumMg;
      if (p.caffeineMg == null) caffeineUnknown++;
      else caff += p.caffeineMg;
    }

  return {
    hours,
    band,
    targetCarbs,
    doses,
    carbs: Math.round(carbs),
    sodium: Math.round(sodium),
    sodiumUnknown,
    caffeine: Math.round(caff),
    caffeineUnknown,
    caffeineLimit,
    caffeineDoses,
  };
}

export function formatClock(min: number) {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}` : `0:${String(m).padStart(2, "0")}`;
}
