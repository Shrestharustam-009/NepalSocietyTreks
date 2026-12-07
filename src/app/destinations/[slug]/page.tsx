import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { TripDetailView } from "@/components/destinations/TripDetailView";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  getAllTripSlugs,
  getRelatedTrips,
  getSiteSettings,
  getTripBySlug,
} from "@/lib/data";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildTouristTripJsonLd,
  buildTripMetadata,
} from "@/lib/seo";

export async function generateStaticParams() {
  const slugs = await getAllTripSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [trip, settings] = await Promise.all([
    getTripBySlug(slug),
    getSiteSettings(),
  ]);

  if (!trip) {
    return {
      title: "Route Not Found",
      description:
        "That Himalayan journey could not be located in our expedition ledger.",
      robots: { index: false, follow: false },
    };
  }

  return buildTripMetadata(trip, settings);
}

async function DestinationDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [trip, settings] = await Promise.all([
    getTripBySlug(slug),
    getSiteSettings(),
  ]);

  if (!trip) {
    return (
      <div className="min-h-[70vh] bg-[#f8fafc] flex flex-col items-center justify-center px-4 text-center">
        <h1 className="font-heading text-[22px] sm:text-[26px] font-semibold text-slate-900">
          Route Not Found
        </h1>
        <p className="mt-2 text-[13px] text-slate-600 max-w-md">
          That Himalayan journey could not be located in our expedition ledger.
        </p>
        <Link
          href="/destinations"
          className="mt-5 rounded-[6px] bg-[var(--brand-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 transition-opacity"
        >
          Browse All Destinations
        </Link>
      </div>
    );
  }

  const related = await getRelatedTrips(
    trip.slug,
    trip.region,
    trip.categories,
    4
  );

  return (
    <>
      <JsonLd data={buildTouristTripJsonLd(trip, settings)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Destinations", path: "/destinations" },
          { name: trip.name, path: `/destinations/${trip.slug}` },
        ])}
      />
      {trip.faqs.length > 0 && <JsonLd data={buildFaqJsonLd(trip.faqs)} />}
      <TripDetailView
        trip={trip}
        related={related}
        whatsappNumber={settings.whatsappNumber}
        bookingWhatsappNumber={
          settings.bookingWhatsappNumber || settings.whatsappNumber
        }
        contactEmail={settings.contactEmail}
        expertAdviceAvatarUrl={settings.expertAdviceAvatarUrl}
      />
    </>
  );
}

export default function DestinationDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center text-sm font-medium text-[var(--brand-primary)]">
          Loading Expedition Dossier…
        </div>
      }
    >
      <DestinationDetailContent params={params} />
    </Suspense>
  );
}
