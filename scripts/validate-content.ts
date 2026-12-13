// Validates every Markdown file under content/ against lib/schema.ts. Run by `npm run build` first.
import { ContentError, loadAll } from "../lib/content";
import { loadProducts } from "../lib/products";
import { loadBackyardRaces } from "../lib/backyard";

try {
  const { posts, pages, authors } = loadAll();
  const ads = posts.filter((p) => p.contentType === "advertorial").length;
  const slugs = new Set(posts.map((p) => p.slug));
  const products = loadProducts();
  for (const p of products) {
    if (!slugs.has(p.review)) throw new ContentError(`data/products.json: ${p.id} points to missing review "${p.review}"`);
  }
  console.log(`products ok: ${products.length} products, each linked to its review`);
  const pageSlugs = new Set(pages.map((p) => p.slug));
  const races = loadBackyardRaces();
  for (const r of races) {
    for (const s of [r.resultsPage, r.eventPage].filter(Boolean) as string[]) {
      if (!pageSlugs.has(s) && !slugs.has(s)) throw new ContentError(`data/backyard-ultra.json: ${r.id} points to missing page "${s}"`);
    }
  }
  console.log(`backyard ok: ${races.length} races, ${races.reduce((n, r) => n + r.loopsPerStarter.length, 0)} starters`);
  console.log(`content ok: ${posts.length} posts (${ads} advertorials), ${pages.length} pages, ${authors.length} authors`);
} catch (e) {
  if (e instanceof ContentError) {
    console.error("content check failed:\n" + e.message);
    process.exit(1);
  }
  throw e;
}
