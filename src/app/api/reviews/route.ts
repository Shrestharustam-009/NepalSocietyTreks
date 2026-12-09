import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { getOptionalCustomer } from "@/lib/auth/guards";

const submitReviewSchema = z.object({
  tripSlug: z.string().trim().min(1, "Trip slug is required").max(160),
  rating: z.coerce.number().int().min(1).max(5),
  title: z
    .string()
    .trim()
    .max(160)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  comment: z
    .string()
    .trim()
    .min(10, "Please write at least 10 characters about your experience.")
    .max(3000),
  authorCountry: z
    .string()
    .trim()
    .max(80)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  tripDate: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export async function POST(request: Request) {
  const auth = await getOptionalCustomer();
  if (!auth) {
    return NextResponse.json(
      { ok: false, error: "Please sign in to submit a traveller review." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = submitReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ||
            "Please check your review details and try again.",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const trip = await prisma.trip.findUnique({
      where: { slug: d.tripSlug },
      select: { id: true, name: true },
    });

    if (!trip) {
      return NextResponse.json(
        { ok: false, error: "Package not found." },
        { status: 404 }
      );
    }

    let parsedDate: Date | null = null;
    if (d.tripDate) {
      const candidate = new Date(d.tripDate);
      if (!Number.isNaN(candidate.getTime())) {
        parsedDate = candidate;
      }
    }

    const authorName = auth.customer.fullName?.trim() || "Verified Traveller";
    const authorCountry =
      d.authorCountry ||
      auth.customer.country?.trim() ||
      auth.customer.nationality?.trim() ||
      null;

    const created = await prisma.tripReview.create({
      data: {
        tripId: trip.id,
        authorName,
        authorCountry,
        rating: d.rating,
        title: d.title,
        comment: d.comment,
        tripDate: parsedDate,
        verified: true,
        isPublished: false,
      },
      select: {
        id: true,
        rating: true,
        title: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        review: created,
        message:
          "Thank you for sharing your story! Your review has been sent to our Kathmandu team for approval.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Review submission error:", err);
    return NextResponse.json(
      { ok: false, error: "Unable to submit review right now." },
      { status: 500 }
    );
  }
}
