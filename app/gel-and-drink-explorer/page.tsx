import type { Metadata } from "next";
import Link from "next/link";
import { ProductExplorer } from "@/components/ProductExplorer";
import { loadProducts } from "@/lib/products";

export const metadata: Metadata = {
  title: "Energy Gel and Drink Explorer: Carbs, Sodium, Caffeine and Price",
  description:
    "Compare the energy gels, chews and sports drinks Runivore has reviewed by carbs, sodium, caffeine and price per serving, with every figure taken from our reviews.",
  alternates: { canonical: "/gel-and-drink-explorer/" },
};

export default function GelExplorerPage() {
  const products = loadProducts();
  const priced = products.filter((p) => p.priceUsd !== undefined).length;
  return (
    <>
      <div className="hub-head">
        <div className="wrap">
          <p className="eyebrow">Tool</p>
          <h1>Gel and drink explorer</h1>
          <p>
            Line up the {products.length} gels, chews, drinks and electrolytes we&apos;ve reviewed by carbs, sodium,
            caffeine or price per serving. Hover or tap a bar for the full figures, or open a name to read the review.
          </p>
        </div>
      </div>
      <div className="wrap section">
        <ProductExplorer products={products} />

        <div className="planner-notes prose">
          <h2>Where the numbers come from</h2>
          <p>
            Every figure is per serving as stated in our own review of that product, so serving sizes differ: a drink
            mix serving is a whole bottle, while a gel is one packet. Where a review leaves a figure out, or gives it
            with a unit we can&apos;t trust, we list the product as not listed rather than guess.
          </p>
          <p>
            Only {priced} of our {products.length} reviews state a price, so the price view is short. Prices are what the
            review found at the time, converted to US dollars per serving, and shops will differ.
          </p>
          <p>
            Ready to turn this into a race plan? Try the <Link href="/race-fuel-planner/">race fuel planner</Link>, or read
            our{" "}
            <a href="/energygelcomparison-caloriedensity-sodium-caffeine/">gel comparison by calorie density, sodium and caffeine</a>.
          </p>
        </div>
      </div>
    </>
  );
}
