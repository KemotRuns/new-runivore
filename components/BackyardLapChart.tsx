"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { BackyardRace } from "@/lib/backyard";

type Props = { races: BackyardRace[]; survivorsByRace: Record<string, number[]> };

const STEP_MS = 450;
const W = 640;
const H = 240;
const PAD = { top: 16, right: 16, bottom: 36, left: 44 };

function niceTicks(max: number): number[] {
  const step = max > 80 ? 25 : max > 40 ? 20 : 10;
  const ticks: number[] = [];
  for (let v = 0; v <= max; v += step) ticks.push(v);
  return ticks;
}

export function BackyardLapChart({ races, survivorsByRace }: Props) {
  const [raceId, setRaceId] = useState(races[races.length - 1].id);
  const race = races.find((r) => r.id === raceId) ?? races[0];
  const surv = survivorsByRace[race.id];
  const maxLoop = race.winner.loops;
  const starters = race.loopsPerStarter.length;

  const [loop, setLoop] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  // A link such as /backyard-ultra-lap-chart/#2024 opens on that year.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (races.some((r) => r.id === id)) setRaceId(id);
  }, [races]);

  useEffect(() => {
    if (!playing) return;
    timer.current = setInterval(() => {
      setLoop((l) => {
        if (l >= maxLoop) {
          setPlaying(false);
          return l;
        }
        return l + 1;
      });
    }, STEP_MS);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [playing, maxLoop]);

  function pickRace(id: string) {
    setPlaying(false);
    setRaceId(id);
    setLoop(0);
    setHover(null);
  }

  function togglePlay() {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (loop >= maxLoop) setLoop(0);
    setPlaying(true);
  }

  const stillIn = surv[loop];
  const stoppedHere = loop > 0 ? surv[loop - 1] - surv[loop] : 0;

  const headline =
    loop === 0
      ? `${starters} runners line up for loop 1.`
      : loop === maxLoop
        ? `${race.winner.name} finishes loop ${maxLoop} alone and wins, after ${(maxLoop * race.loopKm).toFixed(2)} km.`
        : `${stillIn} of ${starters} finished loop ${loop}.`;

  const sub =
    loop === 0
      ? `A new ${race.loopKm} km loop starts every hour. Press play to watch the field shrink.`
      : loop === maxLoop
        ? `The last ${surv[maxLoop - 1]} runners started loop ${maxLoop}; only the winner made it back in time.`
        : `${
            stoppedHere === 0
              ? "Nobody dropped out on this loop."
              : `${stoppedHere} ${stoppedHere === 1 ? "runner" : "runners"} dropped out on this loop.`
          } That's hour ${loop}, ${(loop * race.loopKm).toFixed(2)} km in.`;

  // Chart geometry
  const iw = W - PAD.left - PAD.right;
  const ih = H - PAD.top - PAD.bottom;
  const x = (l: number) => PAD.left + (l / maxLoop) * iw;
  const yMax = Math.ceil(starters / 10) * 10;
  const y = (v: number) => PAD.top + ih - (v / yMax) * ih;
  let path = `M ${x(0)} ${y(surv[0])}`;
  for (let l = 1; l <= maxLoop; l++) path += ` H ${x(l)} V ${y(surv[l])}`;
  const xTicks = useMemo(() => {
    const step = maxLoop > 30 ? 5 : 4;
    const t: number[] = [];
    for (let l = 0; l <= maxLoop; l += step) t.push(l);
    return t;
  }, [maxLoop]);

  function loopFromPointer(e: React.PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const l = Math.round(((px - PAD.left) / iw) * maxLoop);
    return Math.max(0, Math.min(maxLoop, l));
  }

  const shown = hover ?? loop;

  return (
    <div className="lapchart">
      <fieldset className="seg">
        <legend className="field-label">Race</legend>
        {races.map((r) => (
          <button key={r.id} type="button" aria-pressed={r.id === race.id} onClick={() => pickRace(r.id)}>
            {r.id}
          </button>
        ))}
      </fieldset>

      <div className="lapchart-status" aria-live={playing ? "off" : "polite"}>
        <p className="lapchart-headline">{headline}</p>
        <p className="lapchart-sub">{sub}</p>
      </div>

      <div className="lapchart-controls">
        <button type="button" className="btn" onClick={togglePlay}>
          {playing ? "Pause" : loop >= maxLoop ? "Play again" : loop === 0 ? "Play" : "Resume"}
        </button>
        <label className="lapchart-slider">
          <span className="field-label">Loop {loop} of {maxLoop}</span>
          <input
            type="range"
            min={0}
            max={maxLoop}
            step={1}
            value={loop}
            onChange={(e) => {
              setPlaying(false);
              setLoop(Number(e.target.value));
            }}
          />
        </label>
      </div>

      <ol className="lapchart-dots" aria-hidden="true">
        {race.loopsPerStarter.map((n, i) => {
          const inRace = n >= loop;
          const winner = i === 0 && loop === maxLoop;
          return (
            <li
              key={i}
              className={winner ? "dot dot-win" : inRace ? "dot dot-in" : "dot dot-out"}
              title={i === 0 ? `${race.winner.name}: won with ${n} loops` : `Completed ${n} loop${n === 1 ? "" : "s"}`}
            />
          );
        })}
      </ol>
      <p className="lapchart-key">
        Each dot is one starter. <span className="key-in" /> still running <span className="key-out" /> stopped
      </p>

      <figure className="lapchart-figure">
        <figcaption className="field-label">Runners still in the race after each loop, {race.name}</figcaption>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Step chart: ${starters} starters, ${surv[Math.min(12, maxLoop)]} left after loop 12, winner alone after loop ${maxLoop}. The table below has every loop.`}
          onPointerMove={(e) => setHover(loopFromPointer(e))}
          onPointerLeave={() => setHover(null)}
          onClick={(e) => {
            setPlaying(false);
            setLoop(loopFromPointer(e as unknown as React.PointerEvent<SVGSVGElement>));
          }}
        >
          {niceTicks(yMax).map((v) => (
            <g key={v}>
              <line className="grid" x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} />
              <text className="tick" x={PAD.left - 8} y={y(v) + 4} textAnchor="end">
                {v}
              </text>
            </g>
          ))}
          {xTicks.map((l) => (
            <text key={l} className="tick" x={x(l)} y={H - PAD.bottom + 18} textAnchor="middle">
              {l}
            </text>
          ))}
          <text className="tick" x={W - PAD.right} y={H - 4} textAnchor="end">
            loop
          </text>
          <path className="step" d={path} />
          <line className="cursor" x1={x(shown)} x2={x(shown)} y1={PAD.top} y2={PAD.top + ih} />
          <circle className="cursor-dot" cx={x(shown)} cy={y(surv[shown])} r={5} />
          {hover !== null && (
            <g className="chart-tip" transform={`translate(${Math.min(x(hover) + 10, W - PAD.right - 150)}, ${PAD.top + 4})`}>
              <rect width={150} height={44} rx={6} />
              <text x={10} y={18}>
                Loop {hover}
              </text>
              <text x={10} y={36}>
                {surv[hover]} still running
              </text>
            </g>
          )}
        </svg>
      </figure>

      <details className="explorer-missing">
        <summary>See every loop as a table</summary>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Loop</th>
                <th scope="col">Finished it</th>
                <th scope="col">Dropped out on it</th>
              </tr>
            </thead>
            <tbody>
              {surv.slice(1).map((v, i) => {
                const l = i + 1;
                const dropped = surv[l - 1] - v;
                return (
                  <tr key={l}>
                    <td>{l}</td>
                    <td>{v}</td>
                    <td>{dropped}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
