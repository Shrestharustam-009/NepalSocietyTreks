import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth/guards";
import {
  revalidateHomepage,
  revalidatePublicCatalog,
  revalidateSeoAndSettings,
} from "@/lib/admin-cache";

const bookingWhatsappPatchSchema = z.object({
  bookingWhatsappNumber: z
    .preprocess(
      (val) => (typeof val === "string" && val.trim() === "" ? null : val),
      z.string().trim().max(60).nullable().optional()
    )
    .refine(
      (val) =>
        val === undefined ||
        val === null ||
        val.replace(/[^0-9]/g, "").length >= 6,
      "Enter a valid WhatsApp number with country code (at least 6 digits)"
    ),
  expertAdviceAvatarUrl: z
    .preprocess(
      (val) => (typeof val === "string" && val.trim() === "" ? null : val),
      z.string().trim().max(400).nullable().optional()
    )
    .refine(
      (val) =>
        val === undefined ||
        val === null ||
        val.startsWith("/api/uploads/") ||
        val.startsWith("/images/") ||
        val.startsWith("http://") ||
        val.startsWith("https://"),
      "Expert photo URL must be an uploaded /api/uploads/, /images/, or http(s) URL"
    ),
});

export async function PATCH(request: Request) {
  const auth = await requireAdminApi(request, { permission: "trips:write" });
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = bookingWhatsappPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ||
            "Invalid WhatsApp booking settings",
        },
        { status: 400 }
      );
    }

    const { bookingWhatsappNumber, expertAdviceAvatarUrl } = parsed.data;

    const updated = await prisma.siteSetting.upsert({
      where: { id: "default" },
      update: {
        ...(bookingWhatsappNumber !== undefined
          ? { bookingWhatsappNumber }
          : {}),
        ...(bookingWhatsappNumber
          ? { whatsappNumber: bookingWhatsappNumber }
          : {}),
        ...(expertAdviceAvatarUrl !== undefined
          ? { expertAdviceAvatarUrl }
          : {}),
      },
      create: {
        id: "default",
        ...(bookingWhatsappNumber !== undefined
          ? { bookingWhatsappNumber }
          : {}),
        ...(bookingWhatsappNumber
          ? { whatsappNumber: bookingWhatsappNumber }
          : {}),
        ...(expertAdviceAvatarUrl !== undefined
          ? { expertAdviceAvatarUrl }
          : {}),
      },
      select: {
        whatsappNumber: true,
        bookingWhatsappNumber: true,
        expertAdviceAvatarUrl: true,
      },
    });

    revalidateHomepage();
    revalidateSeoAndSettings(["/", "/destinations", "/contact"]);
    revalidatePublicCatalog();

    return NextResponse.json({
      ok: true,
      bookingWhatsappNumber: updated.bookingWhatsappNumber,
      effectiveWhatsappNumber:
        updated.bookingWhatsappNumber || updated.whatsappNumber,
      expertAdviceAvatarUrl: updated.expertAdviceAvatarUrl,
    });
  } catch (err) {
    console.error("PATCH /api/admin/settings/booking-whatsapp error:", err);
    return NextResponse.json(
      {
        ok: false,
        error: "Unable to save WhatsApp booking number right now.",
      },
      { status: 500 }
    );
  }
}
