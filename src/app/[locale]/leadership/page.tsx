import type { Metadata } from "next";
import { Moved } from "@/components/common/Moved";

// Merged into another page; kept so old links still arrive.
export const metadata: Metadata = { title: "Career and leadership — Dr. Eng. Alaa AbuZaiter", robots: { index: false, follow: true } };

export default function Page() {
  return <Moved to="academic-journey#leadership" />;
}
