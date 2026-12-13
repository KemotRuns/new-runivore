// Converts WordPress posts from a WXR export into validated Markdown files.
// Usage: npm run import:wp -- [--topic=<topic>] [--pages] <export.xml> <slug|old=new> [...]
// --pages imports WordPress pages into content/pages instead of posts.
// The export itself is never committed. Raw HTML, scripts, iframes and shortcodes are dropped.
import fs from "node:fs";
import path from "node:path";
import TurndownService from "turndown";
// @ts-expect-error: no types published
import { gfm } from "turndown-plugin-gfm";
import { pageSchema, postSchema } from "../lib/schema";

// --topic=<topic> files every post in this run under one hub (the inventory's approved topic).
const args = process.argv.slice(2);
const forcedTopic = args.find((a) => a.startsWith("--topic="))?.slice(8);
const asPages = args.includes("--pages");
const [xmlPath, ...slugs] = args.filter((a) => !a.startsWith("--"));
if (!xmlPath || !slugs.length) {
  console.error("usage: npm run import:wp -- [--topic=<topic>] <export.xml> <slug|old=new> [...]");
  process.exit(1);
}

// WordPress display names to author profile ids. Names not listed here stop the import.
const AUTHOR_MAP: Record<string, string> = {
  "Runivore Will": "will-teng",
  "Will Teng": "will-teng",
  "Runivore Tom": "tomasz-hasinski",
  "Tomasz Hasinski": "tomasz-hasinski",
  "Cory Lewandowski": "cory",
  "Amber": "amber",
  "3dudes": "runivore-team", // Tom, Dec 12: credit these to a shared Runivore Team byline
};
// WordPress categories to the five topics (first match wins).
const TOPIC_RULES: [RegExp, string][] = [
  [/interview/, "interviews"],
  [/review|energygels/, "reviews"],
  [/race|taipei|community|taiwan/, "races"],
  [/nutrition|fuel/, "nutrition"],
];
const TYPE_RULES: [RegExp, string][] = [
  [/bar[s-]|stroopwafel|yokan/, "bar"],
  [/drink|hydro|mix/, "drink"],
  [/chew/, "chew"],
  [/electrolyte|salt|caps/, "electrolyte"],
  [/gel/, "gel"],
];

const xml = fs.readFileSync(xmlPath, "utf8");
const items = xml.split("<item>").slice(1).map((s) => s.slice(0, s.indexOf("</item>")));
const cdata = (s: string) => s.replace(/^<!\[CDATA\[/, "").replace(/\]\]>$/, "");
const tag = (it: string, name: string) => {
  const m = new RegExp(`<${name}>([\\s\\S]*?)</${name}>`).exec(it);
  return m ? cdata(m[1].trim()) : "";
};
const meta = (it: string) => {
  const out: Record<string, string> = {};
  for (const m of it.matchAll(/<wp:postmeta>\s*<wp:meta_key>([\s\S]*?)<\/wp:meta_key>\s*<wp:meta_value>([\s\S]*?)<\/wp:meta_value>/g))
    out[cdata(m[1].trim())] = cdata(m[2].trim());
  return out;
};
const byId = new Map(items.map((it) => [tag(it, "wp:post_id"), it]));
const authors = new Map<string, string>();
for (const m of xml.matchAll(/<wp:author>([\s\S]*?)<\/wp:author>/g))
  authors.set(tag(m[1], "wp:author_login"), tag(m[1], "wp:author_display_name"));

const redirects = fs.existsSync("data/redirects.csv")
  ? fs.readFileSync("data/redirects.csv", "utf8").trim().split("\n").slice(1).map((l) => l.split(","))
  : [];

const td = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced", bulletListMarker: "-" });
td.use(gfm);
// Video and club widgets become plain links; other iframes are dropped.
td.addRule("iframeLinks", {
  filter: "iframe",
  replacement: (_c, node) => {
    const src = (node as HTMLElement).getAttribute("src") ?? "";
    const yt = src.match(/youtube(?:-nocookie)?\.com\/embed\/([\w-]{6,})/);
    if (yt) return `\n\n[Watch the video on YouTube](https://www.youtube.com/watch?v=${yt[1]})\n\n`;
    const vimeo = src.match(/player\.vimeo\.com\/video\/(\d+)/);
    if (vimeo) return `\n\n[Watch the video on Vimeo](https://vimeo.com/${vimeo[1]})\n\n`;
    const strava = src.match(/strava\.com\/clubs\/([\w-]+)/);
    if (strava) return `\n\n[See the ${strava[1]} club on Strava](https://www.strava.com/clubs/${strava[1]})\n\n`;
    return "";
  },
});
td.remove(["script", "style", "form", "noscript", "object", "embed"]);

// TablePress tables: ids follow creation order, so table N is the Nth tablepress_table item.
const tables = items
  .filter((it) => tag(it, "wp:post_type") === "tablepress_table")
  .sort((a, b) => Number(tag(a, "wp:post_id")) - Number(tag(b, "wp:post_id")));
const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function tableHtml(n: number) {
  const it = tables[n - 1];
  if (!it) return "";
  const rows: string[][] = JSON.parse(tag(it, "content:encoded"));
  const cell = (v: string, t: string) => `<${t}>${esc(v.replace(/<[^>]+>/g, "")).replace(/\n/g, " ")}</${t}>`;
  const [head, ...rest] = rows;
  return `<table><thead><tr>${head.map((v) => cell(v, "th")).join("")}</tr></thead><tbody>${rest
    .map((r) => `<tr>${r.map((v) => cell(v, "td")).join("")}</tr>`)
    .join("")}</tbody></table>`;
}

function autop(html: string) {
  if (/<p[\s>]/i.test(html)) return html;
  return html
    .split(/\n\s*\n/)
    .map((b) => (/^\s*<(h\d|ul|ol|table|figure|div|blockquote)/i.test(b) ? b : `<p>${b.replace(/\n/g, "<br>")}</p>`))
    .join("\n");
}

function clean(html: string) {
  return autop(
    html
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/\[table id=(\d+)[^\]]*\]/g, (_m, n: string) => tableHtml(Number(n)))
      .replace(/\[caption[^\]]*\]([\s\S]*?)\[\/caption\]/g, "<figure>$1</figure>")
      .replace(/\[\/?[a-z_-]+[^\]]*\]/gi, ""), // drop remaining shortcodes
  );
}

const yaml = (v: unknown) => JSON.stringify(v);
fs.mkdirSync("content/posts", { recursive: true });
let failed = 0;
if (asPages) {
  for (const arg of slugs) {
    const [wpSlug, newSlug] = arg.split("=");
    const slug = newSlug ?? wpSlug;
    const it = items.find((i) => tag(i, "wp:post_name") === wpSlug && tag(i, "wp:post_type") === "page");
    if (!it) { console.error(`${slug}: not found as a page`); failed++; continue; }
    const m = meta(it);
    const fm = {
      title: tag(it, "title"),
      slug,
      description: m._yoast_wpseo_metadesc && !m._yoast_wpseo_metadesc.includes("%%") ? m._yoast_wpseo_metadesc.slice(0, 160) : undefined,
      noindex: m["_yoast_wpseo_meta-robots-noindex"] === "1",
    };
    const check = pageSchema.safeParse(fm);
    if (!check.success) { console.error(`${slug}: ${check.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`); failed++; continue; }
    const body = td
      .turndown(clean(tag(it, "content:encoded")))
      .replace(/https?:\/\/(www\.)?runivore\.com\/(?!wp-content)/g, "/")
      .replace(/http:\/\/(www\.)?runivore\.com\/wp-content/g, "https://runivore.com/wp-content")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    const front = Object.entries(fm).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}: ${yaml(v)}`).join("\n");
    fs.writeFileSync(path.join("content/pages", `${slug}.md`), `---\n${front}\n---\n\n${body}\n`);
    console.log(`${slug}: written (page, ${body.split(/\s+/).length} words)`);
  }
  process.exit(failed ? 1 : 0);
}
// "old=new" imports the post at old under a new slug (for non-ASCII WordPress slugs); add a redirect for it.
for (const arg of slugs) {
  const [wpSlug, newSlug] = arg.split("=");
  const slug = newSlug ?? wpSlug;
  const it = items.find((i) => tag(i, "wp:post_name") === wpSlug && tag(i, "wp:post_type") === "post");
  if (!it) { console.error(`${slug}: not found as a post`); failed++; continue; }
  const m = meta(it);
  const link = tag(it, "link").replace(/^http:/, "https:").replace("//www.", "//");
  const login = tag(it, "dc:creator");
  const display = authors.get(login) ?? login;
  const author = AUTHOR_MAP[display];
  if (!author) { console.error(`${slug}: author "${display}" is not mapped to a profile yet`); failed++; continue; }
  const cats = [...it.matchAll(/<category domain="category" nicename="([^"]+)">/g)].map((x) => x[1]).join(" ");
  const tags = [...it.matchAll(/<category domain="post_tag" nicename="[^"]+"><!\[CDATA\[([^\]]+)\]\]><\/category>/g)].map((x) => x[1]);
  const topic = forcedTopic ?? TOPIC_RULES.find(([r]) => r.test(cats))?.[1] ?? "training";
  const productType = topic === "reviews" ? TYPE_RULES.find(([r]) => r.test(slug + " " + cats))?.[1] ?? "other" : null;
  const thumb = m._thumbnail_id ? byId.get(m._thumbnail_id) : undefined;
  const thumbMeta = thumb ? meta(thumb) : {};
  const title = tag(it, "title");
  const fm = {
    title,
    slug,
    description: m._yoast_wpseo_metadesc && !m._yoast_wpseo_metadesc.includes("%%") ? m._yoast_wpseo_metadesc.slice(0, 160) : undefined,
    publishedAt: tag(it, "wp:post_date").slice(0, 10),
    author,
    primaryTopic: topic,
    contentType: topic === "reviews" ? "review" : topic === "interviews" ? "interview" : "guide",
    productType,
    tags,
    heroImage: thumb ? { src: tag(thumb, "wp:attachment_url").replace(/^http:/, "https:"), alt: thumbMeta._wp_attachment_image_alt || title } : null,
    legacy: {
      wpId: Number(tag(it, "wp:post_id")),
      wpUrl: link,
      redirectsFrom: redirects.filter((r) => r[1] === link).map((r) => r[0].replace(/^https:\/\/runivore\.com/, "")),
    },
    seo: {
      title: m._yoast_wpseo_title && !m._yoast_wpseo_title.includes("%%") ? m._yoast_wpseo_title : null,
      noindex: m["_yoast_wpseo_meta-robots-noindex"] === "1",
    },
  };
  const check = postSchema.safeParse(fm);
  if (!check.success) {
    console.error(`${slug}: ${check.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
    failed++;
    continue;
  }
  const heroBase = fm.heroImage ? fm.heroImage.src.replace(/^https?:/, "").replace(/\.\w+$/, "") : null;
  const body = td
    .turndown(clean(tag(it, "content:encoded")))
    .replace(/^#\s+.*\n+/, "") // the title is rendered by the template
    .replace(/https?:\/\/(www\.)?runivore\.com\/(?!wp-content)/g, "/") // internal links become relative
    .replace(/http:\/\/(www\.)?runivore\.com\/wp-content/g, "https://runivore.com/wp-content")
    .replace(/!\[[^\]]*\]\(([^)\s]+)\)\n*/, (img, src: string) =>
      heroBase && src.replace(/^https?:/, "").replace(/-\d+x\d+(?=\.\w+$)/, "").replace(/\.\w+$/, "") === heroBase ? "" : img,
    ) // drop the first image when it repeats the hero image
    .replace(/(?<!!)\[\]\([^)\s]+\)/g, "") // links left empty once their image is gone
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  const front = Object.entries(fm)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}: ${yaml(v)}`)
    .join("\n");
  fs.writeFileSync(path.join("content/posts", `${slug}.md`), `---\n${front}\n---\n\n${body}\n`);
  console.log(`${slug}: written (${topic}${productType ? ", " + productType : ""}, ${body.split(/\s+/).length} words)`);
}
process.exit(failed ? 1 : 0);
