// Validates every Markdown file under content/ against lib/schema.ts. Run by `npm run build` first.
import { ContentError, loadAll } from "../lib/content";

try {
  const { posts, pages, authors } = loadAll();
  const ads = posts.filter((p) => p.contentType === "advertorial").length;
  console.log(`content ok: ${posts.length} posts (${ads} advertorials), ${pages.length} pages, ${authors.length} authors`);
} catch (e) {
  if (e instanceof ContentError) {
    console.error("content check failed:\n" + e.message);
    process.exit(1);
  }
  throw e;
}
