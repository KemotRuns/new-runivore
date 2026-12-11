# Internal linking analysis and plan

Sources: Search Console "Internal links, top target pages" (159 rows) and links found in the exported article and Elementor content (navigation menus excluded).

## What the sitewide links are

Seven pages receive about 230 internal links each, which means every page on the site links to them from the header or footer:

- `/`
- `/about-us-2/`
- `/contact-us/`
- `/privacy/`
- `/terms/`
- `/tuesday-night-lsd/`
- `/volunteer/`

The homepage also gets about 170 links from inside article content, likely an author or "back to home" block repeated in every Elementor post. The Kipchoge calculator gets 58 links that are not in article text, so it is probably in a sidebar or widget. The Honey Stinger review gets 38 links from article text, which looks like a repeated promo block.

None of the top revenue pages are in the header, footer or a repeated block.

## Under-linked pages that earn the most

30 of the 40 highest-click articles have fewer than 10 internal links. The worst 15:

| Page | Clicks (16 mo) | Internal links Google sees | Links in article text |
|---|---|---|---|
| /review-energy-gel-sis-beta-fuel-vs-go-isotonic/ | 2686 | 7 | 6 |
| /review-energygel-decathlon/ | 1663 | 2 | 2 |
| /review-energygel-comparison-sis-maurten-huma/ | 1424 | 7 | 7 |
| /review-protein-bar-clif-builders/ | 1002 | 9 | 9 |
| /the-best-running-stores-in-taipei/ | 890 | 7 | 4 |
| /reivew-gu-vs-maurten/ | 848 | 8 | 8 |
| /do-energy-gels-expire/ | 846 | 3 | 2 |
| /how-to-make-energy-gels-comprehensive-diy-guide/ | 794 | 6 | 5 |
| /review-energy-gel-amino-saurus/ | 718 | 5 | 5 |
| /review-torq-energy-gel/ | 671 | 3 | 3 |
| /review-energy-gel-best-of-2023/ | 616 | 5 | 3 |
| /review-energy-gel-sis-beta-pf990/ | 584 | 8 | 8 |
| /review-energybar-lunabar-lemonszest/ | 522 | 3 | 3 |
| /review-energy-gel-precision-pf30/ | 495 | 4 | 4 |
| /review-sports-drink-sis-hydro-go-tablet/ | 471 | 5 | 5 |

## Orphans and near-orphans

3 published posts have no internal links at all:

- `/taipei-backyard-ultra-january-14-2023/`
- `/running-inspiration-donkey-dry-well/`
- `/xterrataiwan2021/`

54 more posts have only 1 or 2 internal links.

## Topic hubs (decided 2026-12-11)

| Hub | Posts | Clicks (16 mo) |
|---|---|---|
| Reviews | 87 | 23179 |
| Races and Community | 38 | 5455 |
| Nutrition and Fueling | 23 | 1538 |
| Interviews | 26 | 440 |
| Training | 49 | 404 |

Reviews carries the site. Running in Taiwan posts fold into Races and Community, and inspiration posts sit in Training. The topic for each post is in the `proposed_topic` column of `url-inventory.csv`.

## Linking plan

1. **Header and footer:** replace Tuesday Night LSD and Volunteer in the sitewide menu with the hubs (Reviews, Nutrition, Training, Races and Community, Interviews). Keep About, Contact, Privacy and Terms in the footer only. Tuesday Night LSD and Volunteer move to the Races and Community hub.
2. **Hub pages:** each hub lists every article in it, grouped by product type for Reviews (gels, chews, bars, drinks, electrolytes), with the top earners featured at the top.
3. **Article template:** every article links to its hub in the breadcrumb, and ends with 3 to 5 related articles chosen from the same hub and product type. This alone gives every post at least 4 internal links and removes the orphans.
4. **Comparison pages as connectors:** the comparison and "best of" articles (SiS vs Maurten vs Huma, calorie and caffeine comparison, best gels of 2023, best gels for ultras) link to every product review they mention, and each review links back to the comparison.
5. **Contextual links for the top earners:** `internal-link-suggestions.csv` lists, for each of the top 25 pages, five same-topic articles that do not link to it yet. Add those links in the article text during the content import.
6. **Remove the repeated blocks:** the in-content homepage link and the repeated Honey Stinger promo should become template elements (or go), so the link count reflects real editorial links.
7. **Overlapping pairs:** the Maurten Hydrogel and UCAN Edge pairs merge (decided). The others stay separate and cross-link:

- `/32gi-sports-chews-raspberry-lime-review/` (12 clicks) and `/comparison-gu-energy-chews-vs-32gi-sports-chews/` (24 clicks)
- `/all-natural-energy-gels/` (10 clicks) and `/review-huma-all-natural-energy-gels/` (304 clicks)
- `/best-running-tracks-taipei/` (299 clicks) and `/the-best-running-stores-in-taipei/` (890 clicks)
- `/inspiration-no-limit-on-time/` (0 clicks) and `/inspiration-time-wealth/` (0 clicks)
- `/inspiration-podcast-for-running/` (7 clicks) and `/running-inspiration-smiles/` (1 clicks)
- `/potassiums-role-in-endurance-sport-primer-on-common-issues/` (26 clicks) and `/sodium-role-in-endurance-sports-primer-on-common-issues/` (0 clicks)
- `/review-energy-bar-neversecond-c30-fuel-bar/` (15 clicks) and `/review-neversecond-energy-gel-c30/` (367 clicks)
- `/review-energy-gel-sis-beta-fuel-vs-go-isotonic/` (2686 clicks) and `/review-what-is-sis-isotonic-energy-gel/` (1018 clicks)
- `/review-energy-gel-ucan-edge/` (135 clicks) and `/review-ucan-edge-energy-gel-livsteady/` (156 clicks)
- `/review-energygels-maurten-hydrogel/` (231 clicks) and `/review-what-is-maurten-hydrogel-the-no-nonsense-energy-gel/` (89 clicks)
- `/review-sports-drink-nuun-energy/` (13 clicks) and `/review-sports-drink-nuun-recover/` (7 clicks)

8. **Checks in the new build:** a script that reports pages with fewer than 3 inbound links and any internal link to a redirected URL, run on every pull request.
