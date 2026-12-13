import Link from "next/link";
import { TOPICS, TOPIC_LABELS } from "@/lib/schema";

export function Header() {
  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" className="logo">
          <img src="/brand/runivore-wordmark.svg" alt="Runivore" width={180} height={40} />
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
        <div>
          <img className="footer-logo" src="/brand/runivore-logo-white.svg" alt="Runivore: Eat superfoods and run" width={200} height={56} />
          <span>Based in Taipei, Taiwan and Wilmington, North Carolina</span>
        </div>
        <nav aria-label="Footer">
          <Link href="/about/">About</Link>
          <Link href="/race-fuel-planner/">Race fuel planner</Link>
          <Link href="/gel-and-drink-explorer/">Gel and drink explorer</Link>
          <Link href="/backyard-ultra-lap-chart/">Backyard Ultra lap chart</Link>
          <Link href="/contact-us/">Contact</Link>
          <Link href="/about/#sponsored-content">Sponsored content policy</Link>
          <Link href="/privacy/">Privacy</Link>
          <Link href="/terms/">Terms</Link>
        </nav>
      </div>
    </footer>
  );
}
