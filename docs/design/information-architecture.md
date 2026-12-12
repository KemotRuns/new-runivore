# Information architecture and content model (Phase 3 proposal)

Status: proposal for Tom's review. Nothing here is built yet.
Design previews: the "Runivore redesign previews" canvas (homepage, review, reviews hub, About, sponsored article; desktop and mobile).

## Navigation

Main menu, left to right:

| Item | URL | Holds |
|---|---|---|
| Reviews | /reviews/ | Product reviews and comparisons, filterable by product type |
| Nutrition | /nutrition/ | How fueling works: guides, explainers |
| Training | /training/ | Workouts, inspiration, training advice |
| Races & Community | /races/ | Race guides, Taipei running (tracks, stores, weather), community |
| Interviews | /interviews/ | Athlete interviews and "Runners & Workouts" |
| About | /about/ | Team, review approach, contact |

Header also carries search and a newsletter button. Footer: About, Contact, Work with us, Privacy, Terms.
On phones the menu collapses behind a menu button; search stays visible.

Reviews filters (product type, counts from the inventory): Gels 49, Bars 24, Drinks 10, Chews 5, Electrolytes 3, Other 9.
Filters are query-free links (`/reviews/gels/` etc.) so each type page can rank on its own.

Old `/category/...` and `/tag/...` URLs redirect to the matching hub (see `docs/inventory/redirect-map-draft.csv`).
Article URLs stay as they are.

## Page templates

- **Home**: tagline, featured review, topic tiles, most-read reviews, fueling guides, Running in Taipei, interviews, newsletter.
- **Hub** (one template for all five topics): intro, optional product-type filters, "Start here" picks chosen by hand, then all articles (most read or newest).
- **Article / review**: breadcrumb, title, author and date, "How we test" link, disclosure box when needed, on-page contents, body, verdict box (reviews), related articles chosen from the internal-link plan.
- **Author**: photo, bio, articles by that author.
- **About**, **Contact**, legal pages: simple page template.

## Content model (Markdown frontmatter, validated at build)

```yaml
title: string                 # required
slug: string                  # required; matches the live URL path
description: string           # meta description, <= 160 chars
publishedAt: date             # from WordPress, never invented
updatedAt: date | null        # only when the article really changed
author: tomasz-hasinski | will-teng | will-cheng | amber | cory
primaryTopic: reviews | nutrition | training | races | interviews
productType: gel | bar | drink | chew | electrolyte | other | null   # reviews only
products: [string]            # products covered, for comparisons
tags: [string]                # kept WordPress tags, cleaned
heroImage: { src: string, alt: string }
featured: boolean             # homepage pick
startHere: boolean            # hub "Start here" pick
contentType: review | guide | interview | news | advertorial   # advertorial = paid
sponsor:                      # required when contentType is advertorial
  name: string
  url: string                 # rendered with rel="sponsored"
  campaignId: string | null   # internal reference, never shown
affiliate: boolean            # true shows the affiliate note
disclosure: string | null     # extra wording, when the default isn't enough
verdict: string | null        # reviews: short verdict text from the article
related: [slug]               # optional hand-picked; otherwise from the link plan
legacy:
  wpId: number                # WordPress post ID
  wpUrl: string               # original URL
  redirectsFrom: [string]     # old URLs that point here
seo:
  title: string | null        # Yoast title when it differs from title
  canonical: string | null
  noindex: boolean
```

Author profiles live in `content/authors/<id>.md`: name, alias ("Runivore Tom", "Runivore Will"), role, short bio, photo, social links.
Bios for Will Cheng, Amber and Cory are still to come from Tom.

Ratings and scores are not part of the model, because the current reviews don't use them.

## Advertorials (paid, clearly labeled)

Runivore will publish paid product advertorials. Rules the build enforces:

- `contentType: advertorial` needs a `sponsor`; the build fails without one.
- Every card and page shows a yellow **Sponsored** label, plus a top bar "Sponsored · Paid partnership with [Brand]".
- A disclosure box sits above the article body. Default wording (to agree): "[Brand] paid for this article. It is not one of our independent reviews and is not ranked alongside them. Links to [Brand] are sponsored links."
- Byline is "Runivore Partner Content", not a team member, unless Tom decides otherwise.
- Sponsor links get `rel="sponsored"`.
- Advertorials never count toward Most read, review rankings, "Start here" picks or the related-reviews block; they appear in a separate "From our partners" slot.
- They stay in the sitemap and are indexable, with Article schema and no review/rating schema.
- A footer link "Sponsored content policy" points to the policy section on About.

## Audience: global, English

Most visitors come from the US and other English-speaking countries, so the site reads as international:

- Language `en`, US spelling, dates like "June 28, 2023".
- Distances in km with miles alongside; prices in USD where a price is given.
- Taipei content sits under Race and travel guides, not on the homepage hero.
- Footer and About say "Based in Taipei, Taiwan and Wilmington, North Carolina".

## Open points for Tom

- Logo: previews use a text wordmark until the real logo arrives.
- Newsletter and form services: not chosen yet.
- Advertorial disclosure wording and byline: proposed above, to confirm.
- Look: one direction is shown (off-white ground, dark ink, orange and green accents, Space Grotesk headings, Inter body).
