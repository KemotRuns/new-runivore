import type { Metadata } from "next";
import { BackyardLapChart } from "@/components/BackyardLapChart";
import { loadBackyardRaces, survivors } from "@/lib/backyard";

export const metadata: Metadata = {
  title: "Taipei Backyard Ultra Lap Chart: Watch the Field Shrink Loop by Loop",
  description:
    "An animated, loop-by-loop view of every runner at the Taipei Backyard Ultra 2024, 2025 and 2026, from the start line to the last runner standing.",
  alternates: { canonical: "/backyard-ultra-lap-chart/" },
};

export default function BackyardLapChartPage() {
  const races = loadBackyardRaces();
  const survivorsByRace = Object.fromEntries(races.map((r) => [r.id, survivors(r)]));
  return (
    <>
      <div className="hub-head">
        <div className="wrap">
          <p className="eyebrow">Race data</p>
          <h1>Taipei Backyard Ultra lap chart</h1>
          <p>
            In a backyard ultra everyone runs a {races[0].loopKm} km loop every hour until only one runner is left. Pick a
            year and press play to watch the field shrink, loop by loop.
          </p>
        </div>
      </div>
      <div className="wrap section">
        <BackyardLapChart races={races} survivorsByRace={survivorsByRace} />

        <div className="planner-notes prose">
          <h2>Where the numbers come from</h2>
          <p>
            Each runner&apos;s loop count comes from the official results, timed by Beast Runners on RaceResult. A runner
            who started but didn&apos;t finish a loop in time counts as dropping out on that loop. Runners who
            didn&apos;t start are left out.
          </p>
          <ul>
            {races.map((r) => (
              <li key={r.id}>
                {r.name}: {r.loopsPerStarter.length} starters
                {r.didNotStart > 0 ? `, ${r.didNotStart} more didn't start` : ""}. <a href={`/${r.resultsPage}/`}>Results page</a>
                {r.eventPage ? (
                  <>
                    {" "}
                    and <a href={`/${r.eventPage}/`}>race page</a>
                  </>
                ) : null}
                , or the <a href={`https://my.raceresult.com/${r.raceResultId}/results`}>full results on RaceResult</a>.
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
