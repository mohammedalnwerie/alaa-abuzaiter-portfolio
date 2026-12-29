import type { Metadata } from "next";
import { Moved } from "@/components/common/Moved";

// Merged into another page; kept so old links still arrive.
export const metadata: Metadata = { title: "Conference papers — Dr. Eng. Alaa AbuZaiter", robots: { index: false, follow: true } };

export default function Page() {
  return <Moved to="publications?type=conference" />;
}
