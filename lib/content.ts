import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import { authorSchema, pageSchema, postSchema, type Author, type Page, type Post } from "./schema";

const ROOT = path.join(process.cwd(), "content");

export class ContentError extends Error {}

function readDir<T>(dir: string, parse: (data: unknown, file: string) => T): T[] {
  const full = path.join(ROOT, dir);
  if (!fs.existsSync(full)) return [];
  return fs
    .readdirSync(full)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => parse(matter(fs.readFileSync(path.join(full, f), "utf8")), path.join(dir, f)));
}

function check<S extends { safeParse: (d: unknown) => { success: boolean; data?: unknown; error?: { issues: { path: PropertyKey[]; message: string }[] } } }>(
  schema: S,
  data: unknown,
  file: string,
) {
  const r = schema.safeParse(data);
  if (!r.success) {
    const msg = r.error!.issues.map((i) => `  ${i.path.join(".") || "(root)"}: ${i.message}`).join("\n");
    throw new ContentError(`${file}\n${msg}`);
  }
  return r.data;
}

let cache: { posts: Post[]; pages: Page[]; authors: Author[] } | null = null;

export function loadAll() {
  if (cache) return cache;
  const posts = readDir("posts", (m, file) => {
    const fm = m as matter.GrayMatterFile<string>;
    return { ...(check(postSchema, fm.data, file) as object), body: fm.content, file } as Post;
  });
  const pages = readDir("pages", (m, file) => {
    const fm = m as matter.GrayMatterFile<string>;
    return { ...(check(pageSchema, fm.data, file) as object), body: fm.content, file } as Page;
  });
  const authors = readDir("authors", (m, file) => {
    const fm = m as matter.GrayMatterFile<string>;
    return { ...(check(authorSchema, fm.data, file) as object), body: fm.content, file } as Author;
  });

  const seen = new Map<string, string>();
  for (const item of [...posts, ...pages]) {
    const prev = seen.get(item.slug);
    if (prev) throw new ContentError(`duplicate slug "${item.slug}" in ${prev} and ${item.file}`);
    seen.set(item.slug, item.file);
  }
  const authorIds = new Set(authors.map((a) => a.id));
  for (const p of posts) {
    if (!authorIds.has(p.author)) throw new ContentError(`${p.file}: author "${p.author}" has no profile in content/authors`);
    for (const r of p.related) if (!seen.has(r)) throw new ContentError(`${p.file}: related slug "${r}" does not exist`);
  }
  posts.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  cache = { posts, pages, authors };
  return cache;
}

export function renderMarkdown(md: string): string {
  return String(
    unified().use(remarkParse).use(remarkGfm).use(remarkRehype).use(rehypeSlug).use(rehypeStringify).processSync(md),
  );
}

export function headings(md: string): { id: string; text: string }[] {
  const out: { id: string; text: string }[] = [];
  for (const line of md.split("\n")) {
    const m = /^##\s+(.+?)\s*$/.exec(line);
    if (m) {
      const text = m[1].replace(/[*_`]/g, "");
      out.push({ id: slugify(text), text });
    }
  }
  return out;
}

// Matches github-slugger's behavior closely enough for ASCII headings.
function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^\p{L}\p{N}\s-]/gu, "").replace(/\s/g, "-");
}

export const isAd = (p: Post) => p.contentType === "advertorial";
/** Independent (non-sponsored) posts: the only ones allowed in rankings, picks and related blocks. */
export const editorial = (posts: Post[]) => posts.filter((p) => !isAd(p));

export function formatDate(iso: string) {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}
