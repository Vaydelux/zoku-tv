"use client";

import { Suspense, use } from "react";
import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BrandHubView } from "@/components/hubs/BrandHubView";
import { getBrandHubBySlug } from "@/lib/brand-hubs";

export default function BrandHubDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const hub = getBrandHubBySlug(slug);

  if (!hub) {
    return (
      <div className="app-page-shell min-h-screen text-on-surface pb-16">
        <Navbar />
        <main className="mx-auto flex max-w-lg flex-col items-center justify-center gap-4 px-4 py-20 text-center">
          <div className="liquid-glass flex h-14 w-14 items-center justify-center rounded-2xl text-primary">
            <Compass className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-bold text-on-surface">
            Hub not found
          </h1>
          <p className="text-sm text-on-surface-variant">
            That studio or universe hub doesn&apos;t exist. Browse all curated hubs instead.
          </p>
          <Link
            href="/hubs"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 text-xs font-semibold text-primary-contrast"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to All Hubs</span>
          </Link>
        </main>
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60svh] items-center justify-center bg-background">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      }
    >
      <BrandHubView hub={hub} />
    </Suspense>
  );
}
