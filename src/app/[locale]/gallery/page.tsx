import type { Metadata } from "next";
import { publishedPhotos } from "@/content/gallery";

export { default } from "@/views/gallery";

export async function generateMetadata(): Promise<Metadata> {
  const empty = publishedPhotos().length === 0;
  return {
    title: "Gallery — Dr. Eng. Alaa AbuZaiter",
    description: "Photographs from the lab, conferences and university life of Dr. Eng. Alaa AbuZaiter.",
    ...(empty ? { robots: { index: false, follow: false } } : {}),
  };
}
