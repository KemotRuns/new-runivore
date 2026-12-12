"use client";

import { useMemo, useState } from "react";
import { buildPlan, formatClock, packsNeeded, type Experience } from "@/lib/fuel";
import type { Product } from "@/lib/products";

const KM_PER_MI = 1.609344;
const KG_PER_LB = 0.45359237;

const DISTANCES = [
  { id: "10k", label: "10K", km: 10 },
  { id: "half", label: "Half marathon", km: 21.0975 },
  { id: "marathon", label: "Marathon", km: 42.195 },
  { id: "50k", label: "50K", km: 50 },
  { id: "100k", label: "100K", km: 100 },
  { id: "custom", label: "Other distance", km: 0 },
] as const;

const TYPE_LABEL: Record<string, string> = { gel: "Gels", chew: "Chews", drink: "Drinks" };

type Units = "metric" | "us";

function num(v: string) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function formatPace(min: number) {
  const total = Math.round(min * 60);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function tally(items: Product[]) {
  const counts = new Map<string, { name: string; n: number }>();
  for (const p of items) counts.set(p.id, { name: p.name, n: (counts.get(p.id)?.n ?? 0) + 1 });
  return [...counts.values()].map((c) => `${c.n} × ${c.name}`).join(" + ");
}

function fmt(n: number, digits = 0) {
  return n.toLocaleString("en-US", { maximumFractionDigits: digits });
}

export function FuelPlanner({ products }: { products: Product[] }) {
  const carbSources = useMemo(
    () => products.filter((p) => p.use === "race" && (p.carbsG ?? 0) >= 15 && !p.caffeineMg && ["gel", "chew", "drink"].includes(p.type)),
    [products],
  );
  const caffeineSources = useMemo(
    () => products.filter((p) => p.use === "race" && (p.caffeineMg ?? 0) > 0),
    [products],
  );

  const [units, setUnits] = useState<Units>("metric");
  const [distanceId, setDistanceId] = useState<string>("marathon");
  const [custom, setCustom] = useState("30");
  const [hh, setHh] = useState("3");
  const [mm, setMm] = useState("45");
  const [weight, setWeight] = useState("65");
  const [experience, setExperience] = useState<Experience>("new");
  const [mainId, setMainId] = useState((carbSources.find((p) => p.type === "gel" && p.sodiumMg != null) ?? carbSources[0])?.id ?? "");
  const [caffeineId, setCaffeineId] = useState("");

  const preset = DISTANCES.find((d) => d.id === distanceId)!;
  const distanceKm = preset.id === "custom" ? num(custom) * (units === "us" ? KM_PER_MI : 1) : preset.km;
  const totalMin = num(hh) * 60 + num(mm);
  const weightKg = num(weight) * (units === "us" ? KG_PER_LB : 1);
  const main = carbSources.find((p) => p.id === mainId) ?? carbSources[0];
  const caffeine = caffeineSources.find((p) => p.id === caffeineId);

  const ready = distanceKm > 0 && totalMin >= 10 && weightKg >= 30 && main;
  const plan = ready ? buildPlan({ distanceKm, totalMin, weightKg, experience, main, caffeine }) : null;

  const switchUnits = (u: Units) => {
    if (u === units) return;
    const w = num(weight), c = num(custom);
    setWeight(String(Math.round(u === "us" ? w / KG_PER_LB : w * KG_PER_LB)));
    setCustom(String(Math.round((u === "us" ? c / KM_PER_MI : c * KM_PER_MI) * 10) / 10));
    setUnits(u);
  };

  const distLabel = (km: number) => (units === "us" ? `${fmt(km / KM_PER_MI, 1)} mi` : `${fmt(km, 1)} km`);
  const pace = distanceKm > 0 ? totalMin / (units === "us" ? distanceKm / KM_PER_MI : distanceKm) : 0;

  const comparison = plan
    ? carbSources
        .map((p) => ({ p, packs: packsNeeded(plan.targetCarbs, p.carbsG ?? 1) }))
        .sort((a, b) => a.packs - b.packs || a.p.name.localeCompare(b.p.name))
    : [];

  return (
    <div className="planner">
      <form className="planner-form panel" onSubmit={(e) => e.preventDefault()}>
        <fieldset className="seg">
          <legend>Units</legend>
          <button type="button" aria-pressed={units === "metric"} onClick={() => switchUnits("metric")}>km and kg</button>
          <button type="button" aria-pressed={units === "us"} onClick={() => switchUnits("us")}>miles and lb</button>
        </fieldset>

        <label>
          Race distance
          <select value={distanceId} onChange={(e) => setDistanceId(e.target.value)}>
            {DISTANCES.map((d) => (
              <option key={d.id} value={d.id}>{d.label}</option>
            ))}
          </select>
        </label>
        {preset.id === "custom" && (
          <label>
            Distance in {units === "us" ? "miles" : "km"}
            <input inputMode="decimal" value={custom} onChange={(e) => setCustom(e.target.value)} />
          </label>
        )}

        <div className="field-row">
          <label>
            Goal time, hours
            <input inputMode="numeric" value={hh} onChange={(e) => setHh(e.target.value)} />
          </label>
          <label>
            Minutes
            <input inputMode="numeric" value={mm} onChange={(e) => setMm(e.target.value)} />
          </label>
        </div>

        <label>
          Body weight in {units === "us" ? "lb" : "kg"}
          <input inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
        </label>

        <fieldset className="seg">
          <legend>Have you practiced eating while running?</legend>
          <button type="button" aria-pressed={experience === "new"} onClick={() => setExperience("new")}>Not much</button>
          <button type="button" aria-pressed={experience === "practiced"} onClick={() => setExperience("practiced")}>Yes, in training</button>
        </fieldset>

        <label>
          Main fuel
          <select value={main?.id} onChange={(e) => setMainId(e.target.value)}>
            {["gel", "chew", "drink"].map((t) => (
              <optgroup key={t} label={TYPE_LABEL[t]}>
                {carbSources.filter((p) => p.type === t).map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({fmt(p.carbsG ?? 0, 1)} g carbs)</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        <label>
          Caffeine late in the race
          <select value={caffeineId} onChange={(e) => setCaffeineId(e.target.value)}>
            <option value="">No caffeine</option>
            {caffeineSources.map((p) => (
              <option key={p.id} value={p.id}>{p.name} ({p.caffeineMg} mg)</option>
            ))}
          </select>
        </label>
      </form>

      <section className="planner-result" aria-live="polite">
        {!plan || !main ? (
          <p className="panel">Enter a distance, a goal time of at least 10 minutes and your body weight to see a plan.</p>
        ) : (
          <>
            <div className="plan-summary panel">
              <p className="eyebrow">Your plan</p>
              <p className="plan-headline">
                {plan.doses.length === 0 ? "No fuel needed for this race." : tally(plan.doses.flatMap((d) => d.items))}
              </p>
              <p>{plan.band.label}</p>
              <dl className="stats">
                <div><dt>Race time</dt><dd>{formatClock(totalMin)}</dd></div>
                <div><dt>Pace</dt><dd>{formatPace(pace)} /{units === "us" ? "mi" : "km"}</dd></div>
                <div><dt>Carbs</dt><dd>{fmt(plan.carbs)} g{plan.hours > 0 && plan.carbs > 0 ? ` (${fmt(plan.carbs / plan.hours)} g/h)` : ""}</dd></div>
                <div>
                  <dt>Caffeine</dt>
                  <dd>{fmt(plan.caffeine)} mg</dd>
                </div>
              </dl>
              {plan.caffeine > plan.caffeineLimit && (
                <p className="warn">
                  That is more than {fmt(plan.caffeineLimit)} mg, about 3 mg per kg of body weight, the low end of the doses
                  studied. Pick a caffeine-free main fuel or skip the extra caffeine if you are sensitive to it.
                </p>
              )}
              {caffeine && plan.caffeineDoses === 0 && plan.doses.length > 0 && (
                <p className="warn">
                  {caffeine.name} doesn&apos;t fit under your caffeine ceiling of {fmt(plan.caffeineLimit)} mg with this plan, so we left it out.
                </p>
              )}
              <p className="muted small">
                Sodium from this plan: {fmt(plan.sodium)} mg
                {plan.sodiumUnknown > 0 && `, plus ${plan.sodiumUnknown} serving${plan.sodiumUnknown > 1 ? "s" : ""} whose sodium our review doesn't list`}.
                {plan.caffeineUnknown > 0 && " Our review doesn't list caffeine for this fuel, so check the label."}{" "}
                Sweat and sodium losses differ a lot between runners, so water and salt are up to you.
              </p>
            </div>

            {plan.doses.length > 0 && (
              <ol className="timeline panel">
                {plan.doses.map((d, i) => (
                  <li key={i}>
                    <span className="t">{formatClock(d.minute)}</span>
                    <span className="km">{distLabel(d.km)}</span>
                    <span className="what">
                      {d.items.map((p, j) => (
                        <span key={j}>
                          {j > 0 && " + "}
                          <a href={`/${p.review}/`}>{p.name}</a>
                        </span>
                      ))}
                    </span>
                  </li>
                ))}
              </ol>
            )}

            {plan.targetCarbs > 0 && (
              <details className="panel compare">
                <summary>How many of each reviewed product you&apos;d need for {fmt(plan.targetCarbs)} g</summary>
                <table>
                  <thead>
                    <tr><th>Product</th><th>Carbs each</th><th>Needed</th></tr>
                  </thead>
                  <tbody>
                    {comparison.map(({ p, packs }) => (
                      <tr key={p.id}>
                        <td><a href={`/${p.review}/`}>{p.name}</a></td>
                        <td>{fmt(p.carbsG ?? 0, 1)} g per {p.serving.replace(/^1 /, "")}</td>
                        <td>{packs}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            )}
          </>
        )}
      </section>
    </div>
  );
}
