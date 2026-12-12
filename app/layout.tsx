import type { Metadata } from "next";
import { Footer, Header } from "@/components/SiteChrome";
import { ALLOW_INDEXING } from "@/lib/indexing";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://runivore.com"),
  title: { default: "Runivore: Reviews, Interviews, and Advice for Runners by Runners", template: "%s | Runivore" },
  description: "Independent reviews of energy gels, bars, drinks and electrolytes, plus interviews and advice for runners.",
  openGraph: { siteName: "Runivore", type: "website", images: [{ url: "/brand/og-default.png", width: 1200, height: 630, alt: "Runivore" }] },
  robots: ALLOW_INDEXING ? undefined : { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Space+Grotesk:wght@500;700&display=swap"
        />
      </head>
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
