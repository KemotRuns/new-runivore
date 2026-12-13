import Link from "next/link";
import { editorial, isAd, loadAll } from "@/lib/content";
import { PRODUCT_LABELS, PRODUCT_TYPES, REVIEW_TITLES, TOPIC_LABELS, type ProductType, type Topic } from "@/lib/schema";
import { PostCard } from "./PostCard";

export function Hub({ topic, type }: { topic: Topic; type?: ProductType }) {
  const { posts } = loadAll();
  const inTopic = posts.filter((p) => p.primaryTopic === topic);
  const shown = type ? inTopic.filter((p) => p.productType === type) : inTopic;
  const picks = editorial(inTopic).filter((p) => p.startHere);
  const label = type ? REVIEW_TITLES[type] : TOPIC_LABELS[topic].label;
  const types = topic === "reviews" ? PRODUCT_TYPES.filter((t) => inTopic.some((p) => p.productType === t)) : [];
  return (
    <>
      <section className="hub-head">
        <div className="wrap">
          <p className="breadcrumb" style={{ paddingTop: 0 }}>
            <Link href="/">Home</Link> / {type ? <Link href={`/${topic}/`}>{TOPIC_LABELS[topic].label}</Link> : TOPIC_LABELS[topic].label}
          </p>
          <h1>{label}</h1>
          <p>
            {TOPIC_LABELS[topic].blurb}
            {topic === "reviews" ? (
              <>
                {" "}Sponsored articles are labeled and kept out of our review rankings.{" "}
                <Link href="/about/#our-approach-to-reviews">How we test</Link>
              </>
            ) : null}
          </p>
          {topic === "nutrition" || (topic === "reviews" && (!type || ["gel", "chew", "drink"].includes(type))) ? (
            <p>
              <Link href="/race-fuel-planner/" className="btn-outline">
                Plan your race fuel
              </Link>{" "}
              <Link href="/gel-and-drink-explorer/" className="btn-outline">
                Compare gels and drinks
              </Link>
            </p>
          ) : null}
          {topic === "races" ? (
            <p>
              <Link href="/backyard-ultra-lap-chart/" className="btn-outline">
                Backyard Ultra lap chart
              </Link>
            </p>
          ) : null}
          {types.length ? (
            <nav aria-label="Product type" className="chips">
              <Link href="/reviews/" className={type ? "chip" : "chip active"}>
                All
              </Link>
              {types.map((t) => (
                <Link key={t} href={`/reviews/${t}/`} className={t === type ? "chip active" : "chip"}>
                  {PRODUCT_LABELS[t]}
                </Link>
              ))}
            </nav>
          ) : null}
        </div>
      </section>
      {!type && picks.length ? (
        <section className="section wrap">
          <h2>Start here</h2>
          <div className="grid">{picks.map((p) => <PostCard key={p.slug} post={p} />)}</div>
        </section>
      ) : null}
      <section className="section wrap">
        <h2>{type ? label : `All ${TOPIC_LABELS[topic].label.toLowerCase()}`}</h2>
        {shown.length ? (
          <div className="grid">
            {/* Independent posts first; sponsored posts follow, always labeled. */}
            {[...editorial(shown), ...shown.filter(isAd)].map((p) => (
              <PostCard key={p.slug} post={p} />
            ))}
          </div>
        ) : (
          <p className="muted">Articles for this section arrive with the content import.</p>
        )}
      </section>
    </>
  );
}
