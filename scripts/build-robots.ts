import { writeFileSync } from "node:fs";
import { ALLOW_INDEXING } from "../lib/indexing";

// Writes public/robots.txt and public/_headers for this build.
// Until ALLOW_INDEXING=true, every page is sent with X-Robots-Tag: noindex
// and robots.txt asks crawlers to stay away, so the netlify.app copies
// never compete with the live runivore.com.
const robots = ALLOW_INDEXING
  ? "User-agent: *\nAllow: /\n"
  : "User-agent: *\nDisallow: /\n";
const headers = ALLOW_INDEXING ? "" : "/*\n  X-Robots-Tag: noindex, nofollow\n";

writeFileSync("public/robots.txt", robots);
writeFileSync("public/_headers", headers);
console.log(`indexing ${ALLOW_INDEXING ? "allowed" : "blocked"} (robots.txt and _headers written)`);
