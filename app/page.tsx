import Link from "next/link";
import { PostCard } from "@/components/PostCard";
import { editorial, isAd, loadAll } from "@/lib/content";
import { TOPICS, TOPIC_LABELS } from "@/lib/schema";
import popular from "@/data/popular.json";

export default function Home() {
  const { posts } = loadAll();
  const indie = editorial(posts);
  const featured = indie.find((p) => p.featured) ?? indie[0];
  // "Most read" comes from Search Console clicks (data/popular.json) and never includes sponsored posts.
  const mostRead = (popular as string[])
    .map((s) => indie.find((p) => p.slug === s && p.primaryTopic === "reviews"))
    .filter((p): p is NonNullable<typeof p> => Boolean(p) && p !== featured)
    .slice(0, 4);
  const partner = posts.filter(isAd).slice(0, 1);
  const count = (t: (typeof TOPICS)[number]) => posts.filter((p) => p.primaryTopic === t).length;
  return (
    <>
      <section className="wrap hero">
        <div>
          <p className="eyebrow" style={{ color: "var(--muted)" }}>Runivore.com</p>
          <h1>Reviews, interviews, and advice for runners, by runners.</h1>
          <p style={{ fontSize: 19, color: "var(--body)", maxWidth: 520, margin: "0 0 28px" }}>
            Independent reviews of energy gels, bars, drinks and electrolytes, tested in real training and racing, plus
            interviews with runners from around the world.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            <Link href="/reviews/" className="btn">Browse all reviews</Link>
            <Link href="/nutrition/" className="btn-outline">Fueling guides</Link>
          </div>
        </div>
        {featured ? <PostCard post={featured} /> : null}
      </section>

      <section className="wrap section">
        <h2>Explore by topic</h2>
        <div className="tiles">
          {TOPICS.map((t) => (
            <Link key={t} href={`/${t}/`} className="tile">
              <strong>{TOPIC_LABELS[t].label}</strong>
              <span>{TOPIC_LABELS[t].blurb}{count(t) ? ` · ${count(t)} ${count(t) === 1 ? "article" : "articles"}` : ""}</span>
            </Link>
          ))}
        </div>
      </section>

      {mostRead.length ? (
        <section className="wrap section">
          <h2>Most-read reviews</h2>
          <div className="grid">{mostRead.map((p) => <PostCard key={p.slug} post={p} />)}</div>
        </section>
      ) : null}

      {partner.length ? (
        <section className="wrap section">
          <h2>From our partners</h2>
          <div className="grid">{partner.map((p) => <PostCard key={p.slug} post={p} />)}</div>
        </section>
      ) : null}
    </>
  );
}
