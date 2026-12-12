import type { Metadata } from "next";
import { Hub } from "@/components/Hub";
import { PRODUCT_TYPES, REVIEW_TITLES, type ProductType } from "@/lib/schema";

export const dynamicParams = false;
export function generateStaticParams() {
  return PRODUCT_TYPES.map((type) => ({ type }));
}

type Props = { params: Promise<{ type: ProductType }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { type } = await params;
  return { title: REVIEW_TITLES[type] };
}

export default async function TypePage({ params }: Props) {
  const { type } = await params;
  return <Hub topic="reviews" type={type} />;
}
