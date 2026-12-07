import { cacheLife, cacheTag } from "next/cache";
import type {
  GoogleReviewItemDTO,
  GoogleReviewsPayloadDTO,
  HomepageConfigDTO,
} from "@/lib/types";

interface GooglePlaceReviewRaw {
  rating?: number;
  relativePublishTimeDescription?: string;
  text?: { text?: string };
  originalText?: { text?: string };
  authorAttribution?: {
    displayName?: string;
    photoUri?: string;
  };
}

interface GooglePlaceResponseRaw {
  displayName?: { text?: string };
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  reviews?: GooglePlaceReviewRaw[];
}

export async function getGooglePlaceReviews(
  config: HomepageConfigDTO
): Promise<GoogleReviewsPayloadDTO> {
  "use cache";
  cacheLife("hours");
  cacheTag("homepage", "google-reviews");

  const fallback: GoogleReviewsPayloadDTO = {
    source: "curated",
    businessName: config.googleReviewsBusinessName || config.brandShortName,
    rating: config.googleReviewsRating || 4.9,
    totalCount: config.googleReviewsTotalCount || 128,
    mapsUrl: config.googleReviewsUrl || "https://www.google.com/maps",
    reviews: config.googleReviewsItems ?? [],
  };

  const placeId = config.googleReviewsPlaceId?.trim();
  const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();

  if (!config.googleReviewsEnabled || !placeId || !apiKey) {
    return fallback;
  }

  try {
    const res = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
      {
        method: "GET",
        headers: {
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask":
            "displayName,rating,userRatingCount,googleMapsUri,reviews",
        },
        signal: AbortSignal.timeout(5000),
      }
    );

    if (!res.ok) {
      return fallback;
    }

    const data = (await res.json()) as GooglePlaceResponseRaw;
    const rawReviews = Array.isArray(data.reviews) ? data.reviews : [];

    const mappedReviews: GoogleReviewItemDTO[] = rawReviews.flatMap(
      (rev, idx): GoogleReviewItemDTO[] => {
        const comment =
          rev.text?.text?.trim() || rev.originalText?.text?.trim() || "";
        const authorName = rev.authorAttribution?.displayName?.trim() || "";
        if (!comment || !authorName) return [];
        return [
          {
            id: `google-live-${idx + 1}`,
            authorName,
            authorPhotoUrl: rev.authorAttribution?.photoUri ?? null,
            rating: Math.min(5, Math.max(1, Math.round(rev.rating ?? 5))),
            comment,
            relativeTime:
              rev.relativePublishTimeDescription?.trim() || "Recent",
          },
        ];
      }
    );

    if (mappedReviews.length === 0) {
      return fallback;
    }

    return {
      source: "google-live",
      businessName: data.displayName?.text?.trim() || fallback.businessName,
      rating:
        typeof data.rating === "number" && Number.isFinite(data.rating)
          ? Number(data.rating.toFixed(1))
          : fallback.rating,
      totalCount:
        typeof data.userRatingCount === "number" &&
        Number.isFinite(data.userRatingCount)
          ? data.userRatingCount
          : fallback.totalCount,
      mapsUrl: data.googleMapsUri?.trim() || fallback.mapsUrl,
      reviews: mappedReviews,
    };
  } catch {
    return fallback;
  }
}
