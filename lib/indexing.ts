// Search engines stay out until cutover. At cutover, set ALLOW_INDEXING=true
// in Netlify's production context only, so previews never get indexed.
export const ALLOW_INDEXING = process.env.ALLOW_INDEXING === "true";
