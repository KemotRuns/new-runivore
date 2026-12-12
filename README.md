# Runivore

The new runivore.com: a static Next.js site built from Markdown, deployed on Netlify.

## Work on it

```
npm install
npm run dev        # http://localhost:3000
npm run build      # checks content, writes redirects, builds to out/
```

## Content

- `content/posts/*.md`: articles. The frontmatter is checked against `lib/schema.ts` on every build; a bad field stops the build and names the file.
- `content/pages/*.md`: standalone pages such as About.
- `content/authors/*.md`: author profiles.
- Sponsored posts use `contentType: advertorial` and need a `sponsor`. They are labeled everywhere and kept out of rankings, most-read and related blocks.

Import a WordPress post from an export (the export is never committed):

```
npm run import:wp -- path/to/export.xml <slug> [<slug> ...]
```

## Redirects

`data/redirects.csv` comes from the Phase 2 redirect map. `npm run redirects` turns it into `public/_redirects` for Netlify.

## Search indexing

The site stays out of search engines until cutover. Every build writes `public/robots.txt` and `public/_headers` (`X-Robots-Tag: noindex, nofollow`) and adds a robots noindex meta tag, unless `ALLOW_INDEXING=true`. At cutover, set `ALLOW_INDEXING=true` in Netlify's production context only, so deploy previews never get indexed.

## Brand

From Tom's brand file (Runivore_Logo_All, Dec 2026): red `#ED2124`, yellow `#FCEC21`, dark gray `#3E3A39` (the "black" logo color), and a red-to-yellow gradient on the speed lines. Tagline: "Eat superfoods and run". Minimum logo width is 100 px without the tagline and 128 px with it.

Logo files in `public/brand/` were cut from that file as vectors: `runivore-wordmark.svg` (header), `runivore-logo-slogan.svg`, `runivore-logo-white.svg` (dark backgrounds, footer) and `runivore-icon.svg` (also `app/icon.svg`, the favicon). Links and buttons use a deeper red (`#C41A1E`) so white text and links stay readable.
