"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

/** An address that used to be its own page. Old links and bookmarks land on the page that holds it now. */
export function Moved({ to }: { to: string }) {
  const router = useRouter();
  const isAr = useParams<{ locale: string }>()?.locale !== "en";
  const href = `/${isAr ? "ar" : "en"}/${to}`;
  useEffect(() => router.replace(href), [router, href]);
  return (
    <div className="wrap py-24">
      <h1 className="text-title font-bold">{isAr ? "انتقلت هذه الصفحة" : "This page has moved"}</h1>
      <Link href={href} className="mt-4 inline-block text-body font-semibold text-temper-text underline underline-offset-[6px]">
        {isAr ? "افتح الصفحة الجديدة" : "Open the new page"}
      </Link>
    </div>
  );
}
