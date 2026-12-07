import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth/guards";
import {
  revalidateHomepage,
  revalidatePublicCatalog,
  revalidateSeoAndSettings,
} from "@/lib/admin-cache";
import { parseSiteLanguage, SITE_LANGUAGE_CODES } from "@/lib/languages";

const defaultLanguagePatchSchema = z.object({
  defaultLanguage: z.enum(SITE_LANGUAGE_CODES),
});

export async function PATCH(request: Request) {
  const auth = await requireAdminApi(request, { permission: "seo:write" });
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = defaultLanguagePatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ||
            "Invalid default language option",
        },
        { status: 400 }
      );
    }

    const { defaultLanguage } = parsed.data;

    const updated = await prisma.siteSetting.upsert({
      where: { id: "default" },
      update: { defaultLanguage },
      create: {
        id: "default",
        defaultLanguage,
      },
      select: {
        defaultLanguage: true,
      },
    });

    revalidateHomepage();
    revalidateSeoAndSettings(["/", "/destinations", "/blog", "/contact", "/treks"]);
    revalidatePublicCatalog();

    return NextResponse.json({
      ok: true,
      defaultLanguage: parseSiteLanguage(updated.defaultLanguage),
    });
  } catch (err) {
    console.error("PATCH /api/admin/settings/language error:", err);
    return NextResponse.json(
      {
        ok: false,
        error: "Unable to save default language right now.",
      },
      { status: 500 }
    );
  }
}
