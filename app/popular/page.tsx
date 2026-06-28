import { Metadata } from "next";
import Link from "next/link";
import Header from "../components/Header";
import Footer from "../components/Footer";
import WallpaperGrid from "../components/WallpaperGrid";
import SearchBar from "../components/SearchBar";
import CategoryList from "../components/CategoryList";
import { TimeRangeTabs } from "../components/TimeRangeTabs";
import {
  categories,
  getAllWallpapers as getStaticAll,
  type Wallpaper,
} from "../lib/wallpapers";
import {
  getPopularWallpapersServer,
  type TimeRange,
} from "@/lib/wallpaper-store-server";
import {
  resolveImageUrl,
  toAbsoluteImageUrl,
} from "@/lib/wallpaper-image";
import { createSlug } from "@/lib/slug";
import { ArrowLeft } from "lucide-react";

const SITE_URL = "https://tavrynewallpapers.vercel.app";
const SITE_NAME = "Tavryne Wallpapers";

export const dynamic = "force-dynamic";
export const revalidate = 60;

const VALID_TIMES = new Set<TimeRange>(["24h", "week", "month", "all"]);

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const time = (typeof sp?.time === "string" ? sp.time : "all") as TimeRange;
  const suffix = time !== "all" ? ` (${time})` : "";
  return {
    title: `Popular Wallpapers${suffix} | ${SITE_NAME}`,
    description: `The most-liked wallpapers on ${SITE_NAME}. Discover what the community loves most — 4K, HD, and 8K anime, gaming, cyberpunk, and aesthetic wallpapers.`,
    keywords: [
      "popular wallpapers",
      "most liked",
      "top wallpapers",
      "trending wallpapers",
      "best wallpapers",
      SITE_NAME,
    ],
    alternates: {
      canonical: `${SITE_URL}/popular`,
      languages: {
        en: `${SITE_URL}/popular`,
        'x-default': `${SITE_URL}/popular`,
      },
    },
    openGraph: {
      type: "website",
      locale: "en_US",
      url: `${SITE_URL}/popular`,
      siteName: SITE_NAME,
      title: `Popular Wallpapers | ${SITE_NAME}`,
      description: `The most-liked wallpapers on ${SITE_NAME}.`,
      images: [{ url: `${SITE_URL}/og-image.png`, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: `Popular Wallpapers | ${SITE_NAME}`,
      description: `The most-liked wallpapers on ${SITE_NAME}.`,
      images: [`${SITE_URL}/og-image.png`],
    },
  };
}

/**
 * Most-liked wallpapers — sorted by favorites (likes) descending.
 */
async function loadPopular(timeRange: TimeRange): Promise<Wallpaper[]> {
  const fromFs = await getPopularWallpapersServer(60, timeRange);
  if (fromFs.length > 0) {
    return fromFs as unknown as Wallpaper[];
  }
  return getStaticAll()
    .slice()
    .sort((a, b) => (b.favorites ?? 0) - (a.favorites ?? 0))
    .slice(0, 60);
}

export default async function PopularPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const rawTime = sp?.time;
  const time = typeof rawTime === "string" && VALID_TIMES.has(rawTime as TimeRange)
    ? (rawTime as TimeRange)
    : "all";
  const popular = await loadPopular(time);

  const collectionPage = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Popular Wallpapers | ${SITE_NAME}`,
    description: `The most-liked wallpapers on ${SITE_NAME}.`,
    url: `${SITE_URL}/popular`,
    numberOfItems: popular.length,
    isPartOf: { "@id": `${SITE_URL}/#website` },
    publisher: { "@id": `${SITE_URL}/#organization` },
    inLanguage: "en",
  };

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Popular", item: `${SITE_URL}/popular` },
    ],
  };

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Most Liked Wallpapers",
    url: `${SITE_URL}/popular`,
    numberOfItems: popular.length,
    itemListElement: popular.slice(0, 20).map((w, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: w.title,
      url: `${SITE_URL}/wallpaper/${w.id}/${createSlug(w.title)}`,
      image:
        toAbsoluteImageUrl(resolveImageUrl(w), SITE_URL) ??
        `${SITE_URL}/wallpapers/${w.filename}`,
    })),
  };

  const jsonLd = [collectionPage, breadcrumb, itemList];

  return (
    <>
      {jsonLd.map((schema, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 pt-20" role="main" id="main-content">
          <div className="container mx-auto px-4">
            <nav className="py-4" aria-label="Breadcrumb">
              <Link href="/" className="flex items-center text-sm text-muted-foreground hover:text-primary">
                <ArrowLeft size={16} className="mr-1" /> Back to Home
              </Link>
            </nav>

            <h1 className="text-2xl font-bold mb-2">Most Liked Wallpapers</h1>
            <p className="text-muted-foreground mb-6">
              The most-liked wallpapers across {SITE_NAME}, ranked
              live from Firestore.
            </p>

            <section className="mb-6" aria-label="Search">
              <SearchBar />
            </section>

            <section className="mb-8" aria-label="Categories">
              <CategoryList categories={categories} />
            </section>

            <TimeRangeTabs basePath="/popular" current={time} />

            <section aria-labelledby="most-liked-title">
              <WallpaperGrid wallpapers={popular} />
            </section>
          </div>
        </main>
        <Footer />
      </div>
    </>
  );
}
