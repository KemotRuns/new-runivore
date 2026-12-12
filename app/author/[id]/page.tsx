import type { Metadata } from "next";
import { PostCard } from "@/components/PostCard";
import { editorial, loadAll, renderMarkdown } from "@/lib/content";

export const dynamicParams = false;
export function generateStaticParams() {
  return loadAll().authors.map((a) => ({ id: a.id }));
}

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const a = loadAll().authors.find((x) => x.id === id);
  return { title: a?.name };
}

export default async function AuthorPage({ params }: Props) {
  const { id } = await params;
  const { authors, posts } = loadAll();
  const a = authors.find((x) => x.id === id)!;
  const theirs = editorial(posts).filter((p) => p.author === a.id);
  return (
    <>
      <section className="hub-head">
        <div className="wrap">
          <h1>{a.name}</h1>
          <p>
            {a.alias ? `${a.alias} · ` : ""}
            {a.role}
          </p>
          {a.bio ? <div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(a.bio) }} /> : null}
        </div>
      </section>
      <section className="section wrap">
        <h2>Articles by {a.name}</h2>
        {theirs.length ? <div className="grid">{theirs.map((p) => <PostCard key={p.slug} post={p} />)}</div> : <p className="muted">No articles yet.</p>}
      </section>
    </>
  );
}
