import type { Metadata } from "next";
import "./fonts.css";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    template: "%s | Dr. Eng. Alaa AbuZaiter",
    default: "Dr. Eng. Alaa AbuZaiter | Academic Portfolio & Research",
  },
  description: "Official academic and research portfolio of Dr. Eng. Alaa A. AbuZaiter, Dean of Software Engineering and Artificial Intelligence at University of Palestine.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html>
      <body className="min-h-screen flex flex-col font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
