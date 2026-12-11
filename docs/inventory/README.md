# Runivore inventory: Phase 1 baseline and Phase 2 decisions

Prepared 2026-12-11 from the WordPress export of 2026-12-11 and Search Console exports (16 months). Everything here is a proposal. Nothing on the live site has changed.

## Files

| File | What it holds |
|---|---|
| `url-inventory.csv` | 2,390 URLs: every post, page, category, tag and media file in the export, plus 47 URLs Google knows that the export does not. Joined with clicks, impressions, average position, external and internal links, URL variants, Yoast fields, Elementor and embed flags, a proposed topic hub, outcome, reason and redirect target. |
| `redirect-map-draft.csv` | 115 proposed 301s: slug typos, old slugs, category and tag archives to hubs, two Elementor duplicates. |
| `operational-pages.csv` | 22 testing, utility, registration, participant, results and tool URLs, reviewed separately. |
| `internal-link-suggestions.csv` | Top 25 pages by clicks, how many internal links Google sees today, and five same-topic articles that should link to each. |
| `internal-linking.md` | The internal link analysis and the hub linking plan. |
| `scripts/` | The parsers that produced all of this, so it can be rerun on a fresh export. |

## Phase 1 baseline

- **Inventory confirmed:** 223 published posts, 27 published pages, 8 draft posts, 12 categories, 60 tags, 3,258 media items (1,989 unique files with URLs), 6 TablePress tables, 20 Elementor templates, 9 authors.
- **Search Console, 16 months:** 31,860 clicks. Posts and pages take all but 8 of them. The top 10 pages take 37% of clicks.
- **Where the traffic is:** product reviews (gels, bars, drinks) take about 73% of clicks. Nutrition explainers, Taipei guides and Backyard Ultra pages make up most of the rest. Training and inspiration posts (49) brought 404 clicks between them.
- **Archive age:** 157 of 223 posts are from 2022 and 2023. Only 9 are from 2024 or later.
- **Backlinks:** 47 posts and 10 pages have external links in Search Console. The homepage has 249 links from 27 sites. Backyard Ultra event pages carry the next most.
- **Dependencies:** 160 posts are built in Elementor, 116 posts contain inline scripts, 33 have embeds, 4 use TablePress, 4 use the Elementor table of contents. The plugins in use include Yoast, Link Whisper, WPML (Chinese translation status is recorded, but no Chinese URLs appear in Search Console), SiteGround Optimizer, a chatbot (AI Running Coach page) and a form plugin (`all-fields` shortcode on 6 pages).
- **Metadata:** 103 posts have no Yoast meta description. 12 posts are under 300 words.

## Phase 2 findings

1. **URL variants are spread thin.** 134 URLs appear in Search Console under more than one form: `http://`, `www.`, missing trailing slash, Facebook tracking query, and Elementor table-of-contents anchors (`#elementor-toc__heading-anchor-N`, on 3 articles). The new site should serve one https, bare-domain, trailing-slash form and redirect the rest at the host level.
2. **Google keeps showing misspelled and old slugs.** 42 URLs that are not in the export have impressions, mostly misspellings of the SiS, Luna Bar, Clif Builders and energy-gel-vs-candy articles. Each has a 301 to the live article in the redirect map. Four have no clear match and are proposed for 410.
3. **Seven URLs take every sitewide link** (about 230 each): home, about-us-2, contact-us, privacy, terms, tuesday-night-lsd and volunteer. The best-earning articles get 2 to 9 internal links each. See `internal-linking.md`.
4. **Overlapping articles exist, but none is a clear merge.** Pairs such as the two Maurten Hydrogel reviews and the two UCAN Edge reviews both earn clicks. They are kept and flagged for your decision rather than merged automatically.
5. **Media:** 581 files are referenced in content or have image-search impressions. 1,408 are not referenced in the exported content and are proposed to stay in the backup only. 32 images are indexed under `http://`, so keep the `/wp-content/uploads/` paths on the new site or redirect them.
6. **Operational pages:** two participant lists show people's names, one registration spreadsheet sits in the site root (`/BackyardUltra-GroupRegistration2025.xlsx`), and the "Secret Expense Tracking Page" is public. These should not move to the public site.

## Proposed outcomes (counts)

| Type | Keep | Improve | Merge (301) | Retain outside search | Remove |
|---|---|---|---|---|---|
| Posts (223) | 178 | 45 | 0 | 0 | 0 |
| Pages (27) | 14 | 2 | 1 | 6 | 4 |
| Categories (12) | | | 11 | | 1 |
| Tags (60) | | | 60 | | |
| URLs only in Search Console (46) | | | 42 | | 4 |
| Media files (1,989) | 581 | | | 1,408 (backup only) | |

"Improve" means 30,000 or more impressions with a click rate under 1.5%: a better title, description, update date and internal links should lift clicks without a rewrite. No post is proposed for removal: only 2 posts have zero impressions, and without analytics there is no evidence that any post gets no traffic.

## Decisions needed from you

1. **Hub URLs (decided Dec 11: new hubs, /category/ pages 301 to them):** new hubs at `/reviews/`, `/nutrition/`, `/training/`, `/races/`, `/interviews/` with the old `/category/` URLs 301ing to them, or keep `/category/...` URLs as the hubs.
2. **Running in Taiwan:** only 5 posts fit it (1,197 clicks). Fold them into Races and Community, or keep it as a small hub because it suits the brand.
3. **Training and inspiration:** 49 posts with 404 clicks. Keep them as one Training hub, or set the inspiration posts apart.
4. **Overlap pairs:** merge the two Maurten Hydrogel reviews and the two UCAN Edge reviews into one each, or keep both and cross-link them. The full list of 11 pairs is in `internal-linking.md`.
5. **Operational pages:** for each row in `operational-pages.csv`, choose rebuild, noindex, or drop. The ones that most need you: the volunteer form, the Kipchoge calculator, the race timing clipboard, AI Running Coach, the Honey Stinger verification page, and both participant lists.
6. **Authors:** map the 9 WordPress authors to profiles. "3dudes" (16 posts) and "Runivore Tom" (55) may be the same person, and "Runivore Will" (146) and "Will Cheng" may be too.
7. **Chinese content:** WPML records Chinese translation status on about 530 items, but no Chinese URLs show in Search Console. Is there a live Chinese version to keep? Two 2017 posts also have Chinese slugs with English titles.
8. **Removal list:** approve the 4 page removals (two test pages, the Elementor welcome draft, the expense page) and the 4 unmatched Search Console URLs for 410.
9. **About page:** move `/about-us-2/` to `/about/` with a 301, or keep the old slug.

## Decisions log

- 2026-12-11: Hub URLs. Tom chose new hubs at `/reviews/`, `/nutrition/`, `/training/`, `/races/` and `/interviews/`. Old `/category/` URLs 301 to them, as drafted in `redirect-map-draft.csv`.

## Access gaps

- **Analytics:** no Google Analytics data yet. Landing-page visits, conversions and enquiries are unknown.
- **Media backup:** the export lists media URLs but not the files themselves. A `wp-content/uploads` backup is needed for Phase 5.
- **Live site checks:** this environment cannot reach runivore.com, so status codes, sitemaps, robots rules and the existing redirect list were not verified. An export of the current redirects (Yoast or SiteGround) would close that gap.
- **DNS and hosting records:** needed before cutover, including the email records.
- **Netlify, newsletter and form services:** needed in Phase 4.
- **Search Console limits:** the Pages export is capped at the rows Google returns (441). Page-to-query pairs are not in the export, so cannibalization between articles could not be checked.
