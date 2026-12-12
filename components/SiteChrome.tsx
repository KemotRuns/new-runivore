import Link from "next/link";
import { TOPICS, TOPIC_LABELS } from "@/lib/schema";

export function Header() {
  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" className="logo">
          <img src="/brand/runivore-logo.png" alt="Runivore" width={180} height={40} />
        </Link>
        <nav aria-label="Main" className="main-nav">
          {TOPICS.map((t) => (
            <Link key={t} href={`/${t}/`}>
              {TOPIC_LABELS[t].label}
            </Link>
          ))}
          <Link href="/about/">About</Link>
        </nav>
        <a href="#newsletter" className="newsletter-btn">
          Get the newsletter
        </a>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer" id="newsletter">
      <div className="wrap">
        <span>Runivore · Based in Taipei, Taiwan and Wilmington, North Carolina</span>
        <nav aria-label="Footer">
          <Link href="/about/">About</Link>
          <Link href="/contact-us/">Contact</Link>
          <Link href="/about/#sponsored-content">Sponsored content policy</Link>
          <Link href="/privacy-policy/">Privacy</Link>
          <Link href="/terms-of-service/">Terms</Link>
        </nav>
      </div>
    </footer>
  );
}
