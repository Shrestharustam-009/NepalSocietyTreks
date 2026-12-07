import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getVisibleTravelInfoNavPages } from "@/lib/data";

async function TravelInfoIndexContent() {
  const navItems = await getVisibleTravelInfoNavPages();
  if (navItems.length > 0) {
    redirect(`/travel-info/${encodeURIComponent(navItems[0].slug)}`);
  }

  return (
    <div className="min-h-[70vh] bg-[#f8f5ef] flex flex-col items-center justify-center px-6 text-center">
      <div className="max-w-md rounded-[8px] border border-[#e6dfd3] bg-white p-8 shadow-2xs space-y-3">
        <h1 className="font-heading text-[20px] font-semibold text-slate-900">
          Travel Information
        </h1>
        <p className="text-[12.5px] text-slate-600 leading-relaxed">
          No public travel guides are currently listed. Explore our trekking packages or contact our team directly.
        </p>
        <Link
          href="/destinations"
          className="inline-flex items-center justify-center rounded-[6px] bg-[#0f4c81] px-5 py-2 text-[12px] font-semibold text-white hover:opacity-90 transition-opacity"
        >
          Browse Destinations
        </Link>
      </div>
    </div>
  );
}

export default function TravelInfoIndexPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] bg-[#f8f5ef] flex items-center justify-center text-xs font-medium text-slate-500">
          Loading travel information…
        </div>
      }
    >
      <TravelInfoIndexContent />
    </Suspense>
  );
}
