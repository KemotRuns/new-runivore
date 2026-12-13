// Validates every Markdown file under content/ against lib/schema.ts. Run by `npm run build` first.
import { ContentError, loadAll } from "../lib/content";
import { loadProducts } from "../lib/products";

try {
  const { posts, pages, authors } = loadAll();
  const ads = posts.filter((p) => p.contentType === "advertorial").length;
  const slugs = new Set(posts.map((p) => p.slug));
  const products = loadProducts();
  for (const p of products) {
    if (!slugs.has(p.review)) throw new ContentError(`data/products.json: ${p.id} points to missing review "${p.review}"`);
  }
  console.log(`products ok: ${products.length} products, each linked to its review`);
  console.log(`content ok: ${posts.length} posts (${ads} advertorials), ${pages.length} pages, ${authors.length} authors`);
} catch (e) {
  if (e instanceof ContentError) {
    console.error("content check failed:\n" + e.message);
    process.exit(1);
  }
  throw e;
}
