import type { Metadata } from "next";
import { Hub } from "@/components/Hub";
import { TOPIC_LABELS } from "@/lib/schema";

export const metadata: Metadata = { title: "Reviews", description: TOPIC_LABELS.reviews.blurb };

export default function ReviewsPage() {
  return <Hub topic="reviews" />;
}
