import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Hub } from "@/components/Hub";
import { PostCard, SponsoredLabel } from "@/components/PostCard";
import { SiteForm } from "@/components/SiteForm";
import { editorial, formatDate, headings, isAd, loadAll, renderMarkdown } from "@/lib/content";
import { PRODUCT_LABELS, TOPICS, TOPIC_LABELS, type Post, type Topic } from "@/lib/schema";

// Topics other than reviews (which has its own folder for /reviews/<type>/).
const HUB_SLUGS = TOPICS.filter((t) => t !== "reviews");

export const dynamicParams = false;
export function generateStaticParams() {
  const { posts, pages } = loadAll();
  return [...HUB_SLUGS, ...posts.map((p) => p.slug), ...pages.map((p) => p.slug)].map((slug) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

function find(slug: string) {
  const { posts, pages } = loadAll();
  return { post: posts.find((p) => p.slug === slug), page: pages.find((p) => p.slug === slug) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if ((HUB_SLUGS as string[]).includes(slug)) return { title: TOPIC_LABELS[slug as Topic].label };
  const { post, page } = find(slug);
  const item = post ?? page;
  if (!item) return {};
  return {
    title: post?.seo.title ?? item.title,
    description: item.description,
    alternates: { canonical: post?.seo.canonical ?? `/${item.slug}/` },
    robots: post?.seo.noindex || page?.noindex ? { index: false } : undefined,
    openGraph: post?.heroImage ? { images: [post.heroImage.src] } : undefined,
  };
}

export default async function SlugPage({ params }: Props) {
  const { slug } = await params;
  if ((HUB_SLUGS as string[]).includes(slug)) return <Hub topic={slug as Topic} />;
  const { post, page } = find(slug);
  if (post) return <Article post={post} />;
  if (page)
    return (
      <div className="wrap article">
        <div className="article-main">
          <h1>{page.title}</h1>
          <div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(page.body) }} />
          {page.form ? <SiteForm kind={page.form} path={`/${page.slug}/`} /> : null}
        </div>
      </div>
    );
  notFound();
}

function Article({ post }: { post: Post }) {
  const { posts, authors } = loadAll();
  const author = authors.find((a) => a.id === post.author)!;
  const ad = isAd(post);
  const toc = headings(post.body);
  // Related blocks never show sponsored posts.
  const pool = editorial(posts).filter((p) => p.slug !== post.slug);
  const related = (post.related.length
    ? post.related.map((s) => pool.find((p) => p.slug === s)).filter((p): p is Post => Boolean(p))
    : pool.filter((p) => p.primaryTopic === post.primaryTopic && (!post.productType || p.productType === post.productType))
  ).slice(0, 3);
  const topic = TOPIC_LABELS[post.primaryTopic];
  const kicker = post.productType ? `${topic.label} · ${PRODUCT_LABELS[post.productType]}` : topic.label;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt ?? post.publishedAt,
    author: ad ? { "@type": "Organization", name: "Runivore" } : { "@type": "Person", name: author.name },
    publisher: { "@type": "Organization", name: "Runivore" },
    image: post.heroImage?.src,
  };
  return (
    <>
      {ad && post.sponsor ? (
        <div className="sponsor-bar">
          <div className="wrap">Sponsored · Paid partnership with {post.sponsor.name}</div>
        </div>
      ) : null}
      <div className="wrap breadcrumb">
        <Link href="/">Home</Link> / <Link href={`/${post.primaryTopic}/`}>{topic.label}</Link>
        {post.productType ? (
          <>
            {" "}/ <Link href={`/reviews/${post.productType}/`}>{PRODUCT_LABELS[post.productType]}</Link>
          </>
        ) : null}
      </div>
      <article className="wrap article">
        <div className="article-main">
          {ad ? <div style={{ marginBottom: 12 }}><SponsoredLabel /></div> : <p className="eyebrow">{kicker}</p>}
          <h1>{post.title}</h1>
          <p className="muted" style={{ margin: "0 0 24px" }}>
            {ad ? "Runivore Partner Content" : <Link href={`/author/${author.id}/`}>{author.name}</Link>}
            {" · "}Published {formatDate(post.publishedAt)}
            {post.updatedAt ? ` · Updated ${formatDate(post.updatedAt)}` : null}
            {!ad && post.contentType === "review" ? (
              <>
                {" · "}
                <Link href="/about/#our-approach-to-reviews">How we test</Link>
              </>
            ) : null}
          </p>
          {ad && post.sponsor ? (
            <section aria-label="Disclosure" className="disclosure">
              <p><strong>This is a paid advertorial.</strong></p>
              <p>
                {post.sponsor.name} paid for this article. It is not one of our independent reviews and is not ranked
                alongside them. Links to {post.sponsor.name} are sponsored links.
              </p>
              {post.disclosure ? <p>{post.disclosure}</p> : null}
            </section>
          ) : post.affiliate || post.disclosure ? (
            <section aria-label="Disclosure" className="disclosure">
              {post.affiliate ? <p>This article contains affiliate links. We may earn a commission if you buy through them.</p> : null}
              {post.disclosure ? <p>{post.disclosure}</p> : null}
            </section>
          ) : null}
          {post.heroImage ? <img src={post.heroImage.src} alt={post.heroImage.alt} style={{ borderRadius: 10, marginBottom: 28 }} /> : null}
          <div className="prose" dangerouslySetInnerHTML={{ __html: sponsorLinks(post, renderMarkdown(post.body)) }} />
          {post.verdict ? (
            <section className="verdict">
              <h2>The verdict</h2>
              <p>{post.verdict}</p>
            </section>
          ) : null}
          {related.length ? (
            <section className="section">
              <h2>{ad ? "Our independent reviews" : "Related"}</h2>
              <div className="grid">{related.map((p) => <PostCard key={p.slug} post={p} />)}</div>
            </section>
          ) : null}
        </div>
        {toc.length > 2 ? (
          <aside className="article-aside">
            <nav aria-label="On this page" className="panel">
              <p className="eyebrow" style={{ color: "var(--muted)" }}>On this page</p>
              <ol style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 8, fontSize: 15 }}>
                {toc.map((h) => (
                  <li key={h.id}><a href={`#${h.id}`}>{h.text}</a></li>
                ))}
              </ol>
            </nav>
          </aside>
        ) : null}
      </article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}

/** In advertorials, mark links to the sponsor's domain as rel="sponsored". Runs on rendered HTML. */
function sponsorLinks(post: Post, html: string) {
  if (!isAd(post) || !post.sponsor) return html;
  const host = new URL(post.sponsor.url).host.replace(/^www\./, "");
  return html.replace(/<a href="(https?:\/\/[^"]+)">/g, (m, url: string) => {
    try {
      const h = new URL(url).host.replace(/^www\./, "");
      return h === host || h.endsWith("." + host) ? `<a href="${url}" rel="sponsored noopener">` : m;
    } catch {
      return m;
    }
  });
}
