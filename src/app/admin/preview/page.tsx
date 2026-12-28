import type { Metadata } from "next";
import { Preview } from "@/admin/Preview";

export const metadata: Metadata = { title: "معاينة", robots: { index: false, follow: false } };

export default function PreviewPage() {
  return <Preview />;
}
