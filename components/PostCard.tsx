import Link from "next/link";
import { isAd } from "@/lib/content";
import { PRODUCT_LABELS, TOPIC_LABELS, type Post } from "@/lib/schema";

export function SponsoredLabel() {
  return <span className="sponsored-label">Sponsored</span>;
}

export function PostCard({ post }: { post: Post }) {
  const ad = isAd(post);
  const kicker = post.productType ? PRODUCT_LABELS[post.productType] : TOPIC_LABELS[post.primaryTopic].label;
  return (
    <Link href={`/${post.slug}/`} className={ad ? "card sponsored" : "card"}>
      {post.heroImage ? <img className="thumb" src={post.heroImage.src} alt="" loading="lazy" /> : <div className="thumb" />}
      <div className="body">
        {ad ? <div><SponsoredLabel /></div> : <span className="eyebrow">{kicker}</span>}
        <span className="title">{post.title}</span>
        {ad && post.sponsor ? <span className="muted">Paid partnership with {post.sponsor.name}</span> : null}
      </div>
    </Link>
  );
}
