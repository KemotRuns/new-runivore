"use client";

import { useMemo, useState } from "react";
import type { Product } from "@/lib/products";

type MetricKey = "carbsG" | "sodiumMg" | "caffeineMg" | "priceUsd";

const METRICS: { key: MetricKey; label: string; unit: string; missing: string }[] = [
  { key: "carbsG", label: "Carbs", unit: "g", missing: "don't list carbs in our review" },
  { key: "sodiumMg", label: "Sodium", unit: "mg", missing: "don't list sodium in our review, or list it with a unit we can't trust" },
  { key: "caffeineMg", label: "Caffeine", unit: "mg", missing: "don't mention caffeine in our review, which usually means none, but check the label" },
  { key: "priceUsd", label: "Price", unit: "", missing: "don't give a price in our review" },
];

const TYPES: { key: string; label: string }[] = [
  { key: "all", label: "All" },
  { key: "gel", label: "Gels" },
  { key: "chew", label: "Chews" },
  { key: "drink", label: "Drinks" },
  { key: "electrolyte", label: "Electrolytes" },
  { key: "other", label: "Other" },
];

const USE_LABEL: Record<Product["use"], string> = {
  race: "During the race",
  "pre-race": "Before the race",
  recovery: "Recovery",
  electrolyte: "Electrolytes",
};

function value(p: Product, key: MetricKey): number | null {
  const v = p[key];
  return v === undefined ? null : v;
}

function format(v: number | null, key: MetricKey): string {
  if (v === null) return "Not listed";
  if (key === "priceUsd") return `$${v.toFixed(2)}`;
  const n = Number.isInteger(v) ? String(v) : v.toFixed(1);
  return key === "carbsG" ? `${n} g` : `${n} mg`;
}

export function ProductExplorer({ products }: { products: Product[] }) {
  const [metric, setMetric] = useState<MetricKey>("carbsG");
  const [type, setType] = useState("all");
  const [active, setActive] = useState<string | null>(null);
  const m = METRICS.find((x) => x.key === metric)!;

  const { shown, missing, max } = useMemo(() => {
    const pool = products.filter((p) => type === "all" || p.type === type);
    const shown = pool
      .filter((p) => value(p, metric) !== null)
      .sort((a, b) => value(b, metric)! - value(a, metric)! || a.name.localeCompare(b.name));
    const missing = pool.filter((p) => value(p, metric) === null);
    const max = Math.max(1e-9, ...shown.map((p) => value(p, metric)!));
    return { shown, missing, max };
  }, [products, metric, type]);

  const typeCounts = useMemo(() => {
    const c: Record<string, number> = { all: products.length };
    for (const p of products) c[p.type] = (c[p.type] ?? 0) + 1;
    return c;
  }, [products]);

  return (
    <div className="explorer">
      <div className="explorer-filters">
        <fieldset className="seg">
          <legend>Compare by</legend>
          {METRICS.map((x) => (
            <button
              key={x.key}
              type="button"
              
              aria-pressed={metric === x.key}
              onClick={() => setMetric(x.key)}
            >
              {x.label}
            </button>
          ))}
        </fieldset>
        <fieldset className="seg">
          <legend>Type</legend>
          {TYPES.filter((t) => typeCounts[t.key]).map((t) => (
            <button
              key={t.key}
              type="button"
              
              aria-pressed={type === t.key}
              onClick={() => setType(t.key)}
            >
              {t.label}
            </button>
          ))}
        </fieldset>
      </div>

      <p className="explorer-summary" aria-live="polite">
        {shown.length === 0
          ? `None of these products have a ${m.label.toLowerCase()} figure in our reviews.`
          : `${shown.length} ${shown.length === 1 ? "product" : "products"} by ${m.label.toLowerCase()} per serving, highest first.`}
        {missing.length > 0 && ` ${missing.length} more ${m.missing}.`}
      </p>

      {shown.length > 0 && (
        <ol className="bars" onMouseLeave={() => setActive(null)}>
          {shown.map((p) => {
            const v = value(p, metric)!;
            const isActive = active === p.id;
            return (
              <li
                key={p.id}
                className={`bar-row${isActive ? " active" : ""}`}
                onMouseEnter={() => setActive(p.id)}
                onFocus={() => setActive(p.id)}
                onBlur={() => setActive(null)}
              >
                <a className="bar-name" href={`/${p.review}/`}>
                  {p.name}
                </a>
                <span className="bar-track" aria-hidden="true">
                  <span className="bar-fill" style={{ width: `${Math.max(1.5, (v / max) * 100)}%` }} />
                </span>
                <span className="bar-value">{format(v, metric)}</span>
                {isActive && (
                  <span className="bar-tip" role="tooltip">
                    <strong>{p.name}</strong>
                    <span>
                      {p.serving} · {USE_LABEL[p.use]}
                    </span>
                    <span>
                      Carbs {format(p.carbsG, "carbsG")} · Sodium {format(p.sodiumMg, "sodiumMg")} · Caffeine{" "}
                      {format(p.caffeineMg, "caffeineMg")}
                    </span>
                    {p.priceNote && <span>Price in our review: {p.priceNote}</span>}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {missing.length > 0 && (
        <details className="explorer-missing">
          <summary>
            {missing.length} without a {m.label.toLowerCase()} figure
          </summary>
          <ul>
            {missing.map((p) => (
              <li key={p.id}>
                <a href={`/${p.review}/`}>{p.name}</a>
                {p.note && metric !== "priceUsd" && metric !== "caffeineMg" ? <span className="small"> {p.note}</span> : null}
              </li>
            ))}
          </ul>
        </details>
      )}

      <details className="compare">
        <summary>See every product as a table</summary>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Product</th>
                <th scope="col">Serving</th>
                <th scope="col">Carbs</th>
                <th scope="col">Sodium</th>
                <th scope="col">Caffeine</th>
                <th scope="col">Price</th>
              </tr>
            </thead>
            <tbody>
              {[...products]
                .filter((p) => type === "all" || p.type === type)
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((p) => (
                  <tr key={p.id}>
                    <th scope="row">
                      <a href={`/${p.review}/`}>{p.name}</a>
                    </th>
                    <td>{p.serving}</td>
                    <td>{format(p.carbsG, "carbsG")}</td>
                    <td>{format(p.sodiumMg, "sodiumMg")}</td>
                    <td>{format(p.caffeineMg, "caffeineMg")}</td>
                    <td>{format(p.priceUsd ?? null, "priceUsd")}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
