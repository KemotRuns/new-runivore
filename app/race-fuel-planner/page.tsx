import type { Metadata } from "next";
import { FuelPlanner } from "@/components/FuelPlanner";
import { loadProducts } from "@/lib/products";

export const metadata: Metadata = {
  title: "Race Fuel Planner: How Many Gels Do You Need?",
  description:
    "Enter your race distance, goal time and body weight to get a carb and caffeine plan built from energy gels, chews and drinks Runivore has reviewed.",
  alternates: { canonical: "/race-fuel-planner/" },
};

export default function RaceFuelPlannerPage() {
  const products = loadProducts();
  const usable = products.filter((p) => p.use === "race" && (p.carbsG ?? 0) >= 15 && !p.caffeineMg).length;
  const caffeinated = products.filter((p) => p.use === "race" && (p.caffeineMg ?? 0) > 0).length;
  return (
    <>
      <div className="hub-head">
        <div className="wrap">
          <p className="eyebrow">Tool</p>
          <h1>Race fuel planner</h1>
          <p>
            Tell us your race and goal time, and we&apos;ll work out how many grams of carbs to take, when to take
            them, and how many packs that is with the gels, chews and drinks we&apos;ve reviewed.
          </p>
        </div>
      </div>
      <div className="wrap section">
        <FuelPlanner products={products} />

        <div className="planner-notes prose">
          <h2>How the plan works</h2>
          <p>
            The carb target comes from race length. Under about 45 minutes you don&apos;t need to eat. For 1 to 2 hours
            the research points to about 30 g of carbs an hour, for 2 to 2.5 hours about 60 g, and past 2.5 hours up to
            90 g an hour from a mix of glucose and fructose, for runners who have trained their gut to take it.
            If you haven&apos;t practiced eating on the run, we start you lower.
          </p>
          <p>
            Fuel starts 20 minutes in and stops 15 minutes before your goal time, spread evenly in between. Caffeine goes
            in the second half of the race, and we keep it under about 3 mg per kg of body weight, the low end of the 3 to
            6 mg per kg studied for performance.
          </p>
          <p>
            Every product figure comes from our own review of that product, and each name links to it. The planner uses{" "}
            {usable} gels, chews and drinks with no caffeine in our review as main fuel, and {caffeinated} caffeinated products as a
            late-race option. Where a review leaves out sodium
            or caffeine, the plan says so instead of guessing.
          </p>
          <p>
            <strong>This is general guidance, not medical advice.</strong> Try any plan on long training runs before race
            day. If you have diabetes or another medical condition, are pregnant, or are sensitive to caffeine, talk to
            your doctor or a sports dietitian first.
          </p>
          <h3>Sources</h3>
          <ul>
            <li>
              Jeukendrup A. (2014). A step towards personalized sports nutrition: carbohydrate intake during exercise.{" "}
              <em>Sports Medicine</em>, 44(Suppl 1), S25–S33.{" "}
              <a href="https://doi.org/10.1007/s40279-014-0148-z">doi.org/10.1007/s40279-014-0148-z</a>
            </li>
            <li>
              Thomas D.T., Erdman K.A., Burke L.M. (2016). American College of Sports Medicine joint position statement:
              nutrition and athletic performance. <em>Medicine &amp; Science in Sports &amp; Exercise</em>, 48(3), 543–568.{" "}
              <a href="https://doi.org/10.1249/MSS.0000000000000852">doi.org/10.1249/MSS.0000000000000852</a>
            </li>
            <li>
              Guest N.S. et al. (2021). International Society of Sports Nutrition position stand: caffeine and exercise
              performance. <em>Journal of the International Society of Sports Nutrition</em>, 18(1).{" "}
              <a href="https://doi.org/10.1186/s12970-020-00383-4">doi.org/10.1186/s12970-020-00383-4</a>
            </li>
          </ul>
          <p>
            More on fueling: <a href="/energy-gel-pro-tips-charts-and-graphics-to-help-you-fuel-right/">energy gel tips and charts</a>{" "}
            and <a href="/reviews/gel/">all our energy gel reviews</a>.
          </p>
        </div>
      </div>
    </>
  );
}
