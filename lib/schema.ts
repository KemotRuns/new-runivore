import { z } from "zod";

export const TOPICS = ["reviews", "nutrition", "training", "races", "interviews"] as const;
export const PRODUCT_TYPES = ["gel", "bar", "drink", "chew", "electrolyte", "other"] as const;
export const AUTHORS = ["tomasz-hasinski", "will-teng", "will-cheng", "amber", "cory", "runivore-team"] as const;
export const CONTENT_TYPES = ["review", "guide", "interview", "news", "advertorial"] as const;

const isoDate = z.union([z.string(), z.date()]).transform((v, ctx) => {
  const d = v instanceof Date ? v : new Date(v);
  if (Number.isNaN(d.getTime())) {
    ctx.addIssue({ code: "custom", message: "not a valid date" });
    return z.NEVER;
  }
  return d.toISOString().slice(0, 10);
});

export const postSchema = z
  .object({
    title: z.string().min(1),
    slug: z.string().regex(/^[a-z0-9][a-z0-9_-]*$/, "lowercase letters, digits, hyphens and underscores (kept from old URLs)"),
    description: z.string().max(160).optional(),
    publishedAt: isoDate,
    updatedAt: isoDate.nullable().optional(),
    author: z.enum(AUTHORS),
    primaryTopic: z.enum(TOPICS),
    contentType: z.enum(CONTENT_TYPES),
    productType: z.enum(PRODUCT_TYPES).nullable().optional(),
    products: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
    heroImage: z.object({ src: z.string(), alt: z.string().min(1) }).nullable().optional(),
    featured: z.boolean().default(false),
    startHere: z.boolean().default(false),
    sponsor: z
      .object({ name: z.string().min(1), url: z.url(), campaignId: z.string().nullable().optional() })
      .nullable()
      .optional(),
    affiliate: z.boolean().default(false),
    disclosure: z.string().nullable().optional(),
    verdict: z.string().nullable().optional(),
    related: z.array(z.string()).default([]),
    legacy: z
      .object({
        wpId: z.number().int(),
        wpUrl: z.url(),
        redirectsFrom: z.array(z.string()).default([]),
      })
      .optional(),
    seo: z
      .object({
        title: z.string().nullable().optional(),
        canonical: z.string().nullable().optional(),
        noindex: z.boolean().default(false),
      })
      .default({ noindex: false }),
  })
  .superRefine((p, ctx) => {
    const ad = p.contentType === "advertorial";
    if (ad && !p.sponsor) ctx.addIssue({ code: "custom", path: ["sponsor"], message: "advertorials need a sponsor" });
    if (!ad && p.sponsor) ctx.addIssue({ code: "custom", path: ["sponsor"], message: "only advertorials have a sponsor" });
    if (ad && (p.featured || p.startHere))
      ctx.addIssue({ code: "custom", path: ["featured"], message: "advertorials can't be featured or Start here picks" });
    if (p.contentType === "review" && p.primaryTopic !== "reviews")
      ctx.addIssue({ code: "custom", path: ["primaryTopic"], message: "reviews belong in the reviews topic" });
    if (p.productType && p.primaryTopic !== "reviews")
      ctx.addIssue({ code: "custom", path: ["productType"], message: "productType is for reviews only" });
  });

export const pageSchema = z.object({
  title: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
  description: z.string().max(160).optional(),
  // "Retain outside search" pages stay reachable but ask search engines not to index them.
  noindex: z.boolean().default(false),
  // Adds a Netlify form under the page body.
  form: z.enum(["contact", "volunteer"]).optional(),
});

export const authorSchema = z.object({
  id: z.enum(AUTHORS),
  name: z.string().min(1),
  alias: z.string().nullable().optional(),
  role: z.string().min(1),
  bio: z.string().nullable().optional(),
  photo: z.string().nullable().optional(),
});

export type Post = z.infer<typeof postSchema> & { body: string; file: string };
export type Page = z.infer<typeof pageSchema> & { body: string; file: string };
export type Author = z.infer<typeof authorSchema> & { body: string; file: string };
export type Topic = (typeof TOPICS)[number];
export type ProductType = (typeof PRODUCT_TYPES)[number];

export const TOPIC_LABELS: Record<Topic, { label: string; blurb: string }> = {
  reviews: { label: "Reviews", blurb: "Energy gels, bars, drinks, chews and electrolytes we have tried in real training and racing." },
  nutrition: { label: "Nutrition", blurb: "How fueling works: guides and explainers." },
  training: { label: "Training", blurb: "Workouts, inspiration and training advice." },
  races: { label: "Races & Community", blurb: "Race guides, running travel and the running community." },
  interviews: { label: "Interviews", blurb: "Conversations with runners and their favorite workouts." },
};

export const REVIEW_TITLES: Record<ProductType, string> = {
  gel: "Energy gel reviews",
  bar: "Energy bar reviews",
  drink: "Sports drink reviews",
  chew: "Energy chew reviews",
  electrolyte: "Electrolyte reviews",
  other: "Other product reviews",
};

export const PRODUCT_LABELS: Record<ProductType, string> = {
  gel: "Gels",
  bar: "Bars",
  drink: "Drinks",
  chew: "Chews",
  electrolyte: "Electrolytes",
  other: "Other",
};
