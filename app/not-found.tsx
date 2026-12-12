import Link from "next/link";

export default function NotFound() {
  return (
    <section className="wrap not-found">
      <h1>Page not found</h1>
      <p>
        This page isn&apos;t here yet, or it has moved. Try <Link href="/reviews/">all reviews</Link> or go back to the{" "}
        <Link href="/">home page</Link>.
      </p>
    </section>
  );
}
