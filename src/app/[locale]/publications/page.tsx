import type { Metadata } from "next";
import { publicationsData } from "@/content/publications";

export { default } from "@/views/publications";

export const metadata: Metadata = {
  title: "Publications",
  description: `${publicationsData.length} scholarly works by Dr. Eng. Alaa AbuZaiter: journal articles, conference papers and book chapters.`,
};
