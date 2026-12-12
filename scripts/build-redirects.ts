// Turns data/redirects.csv (from the Phase 2 redirect map) into public/_redirects for Netlify.
import fs from "node:fs";
import path from "node:path";

const csv = fs.readFileSync(path.join(process.cwd(), "data/redirects.csv"), "utf8").trim().split("\n");
const header = csv.shift()!.split(",");
const iFrom = header.indexOf("from"), iTo = header.indexOf("to"), iStatus = header.indexOf("status");
const rel = (u: string) => u.replace(/^https?:\/\/(www\.)?runivore\.com/, "") || "/";
const lines: string[] = [];
const seen = new Set<string>();
for (const row of csv) {
  const cols = row.split(",");
  const from = rel(cols[iFrom]), to = rel(cols[iTo]), status = cols[iStatus] || "301";
  if (!from || from === to || seen.has(from)) continue;
  seen.add(from);
  lines.push(`${from} ${to} ${status}`);
  // Also catch the same URL without its trailing slash.
  if (from.endsWith("/") && from.length > 1 && !seen.has(from.slice(0, -1))) {
    seen.add(from.slice(0, -1));
    lines.push(`${from.slice(0, -1)} ${to} ${status}`);
  }
}
fs.mkdirSync(path.join(process.cwd(), "public"), { recursive: true });
fs.writeFileSync(path.join(process.cwd(), "public/_redirects"), lines.join("\n") + "\n");
console.log(`redirects: ${lines.length} rules written to public/_redirects`);
