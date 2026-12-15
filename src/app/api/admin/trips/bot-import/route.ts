import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import {
  revalidateBlog,
  revalidatePublicCatalog,
  revalidateTravelInfoPages,
  slugify,
} from "@/lib/admin-cache";
import {
  runBotExtraction,
  runGuideBotExtraction,
  runJournalBotExtraction,
} from "@/lib/trip-import/botEngine";
import { type BotToneId } from "@/lib/trip-import/botTonePresets";
import { requireBotStudioUnlockedApi } from "@/lib/trip-import/botStudioAuth";
import {
  extractUploadedFileSource,
  extractWebUrlSource,
  type ExtractedSource,
} from "@/lib/trip-import/extractSource";

type BotContentType = "trip" | "guide" | "journal";
type DuplicatePolicy = "update_draft" | "skip" | "create_new";

function normName(v: string): string {
  return v
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

async function resolveUniqueSlug(
  base: string,
  checkExists: (candidate: string) => Promise<boolean>
): Promise<string> {
  const root = slugify(base) || `imported-${Date.now()}`;
  if (!(await checkExists(root))) return root;
  for (let i = 2; i < 60; i++) {
    const candidate = `${root}-${i}`;
    if (!(await checkExists(candidate))) return candidate;
  }
  return `${root}-${Date.now()}`;
}

function parseBoolOption(raw: unknown, fallback = true): boolean {
  if (typeof raw === "boolean") return raw;
  if (typeof raw === "string") {
    if (raw === "false" || raw === "0") return false;
    if (raw === "true" || raw === "1") return true;
  }
  return fallback;
}

export async function POST(request: Request) {
  const contentTypeHeader = request.headers.get("content-type") || "";
  let source: ExtractedSource;
  let tone: BotToneId = "editorial";
  let customTone = "";
  let mode: "preview" | "create_draft" = "preview";
  let contentType: BotContentType = "trip";
  let duplicatePolicy: DuplicatePolicy = "update_draft";
  let autoLinkMedia = true;
  let autoLinkGuides = true;

  try {
    let rawUrl = "";
    let uploadedFile: File | null = null;

    if (contentTypeHeader.includes("multipart/form-data")) {
      const formData = await request.formData();
      const fileVal = formData.get("file");
      const urlVal = formData.get("url");
      const toneVal = formData.get("tone");
      const customToneVal = formData.get("customTone");
      const modeVal = formData.get("mode");
      const contentTypeVal = formData.get("contentType");
      const dupVal = formData.get("duplicatePolicy");

      if (typeof toneVal === "string" && toneVal) tone = toneVal as BotToneId;
      if (typeof customToneVal === "string") customTone = customToneVal;
      if (modeVal === "create_draft") mode = "create_draft";
      if (
        contentTypeVal === "guide" ||
        contentTypeVal === "journal" ||
        contentTypeVal === "trip"
      ) {
        contentType = contentTypeVal;
      }
      if (dupVal === "skip" || dupVal === "create_new" || dupVal === "update_draft") {
        duplicatePolicy = dupVal;
      }
      autoLinkMedia = parseBoolOption(formData.get("autoLinkMedia"), true);
      autoLinkGuides = parseBoolOption(formData.get("autoLinkGuides"), true);

      if (fileVal instanceof File && fileVal.size > 0) uploadedFile = fileVal;
      else if (typeof urlVal === "string") rawUrl = urlVal;
    } else {
      const body = (await request.json()) as {
        url?: string;
        tone?: BotToneId;
        customTone?: string;
        mode?: "preview" | "create_draft";
        contentType?: BotContentType;
        duplicatePolicy?: DuplicatePolicy;
        autoLinkMedia?: boolean;
        autoLinkGuides?: boolean;
      };
      if (body.tone) tone = body.tone;
      if (body.customTone) customTone = body.customTone;
      if (body.mode === "create_draft") mode = "create_draft";
      if (
        body.contentType === "guide" ||
        body.contentType === "journal" ||
        body.contentType === "trip"
      ) {
        contentType = body.contentType;
      }
      if (
        body.duplicatePolicy === "skip" ||
        body.duplicatePolicy === "create_new" ||
        body.duplicatePolicy === "update_draft"
      ) {
        duplicatePolicy = body.duplicatePolicy;
      }
      autoLinkMedia = parseBoolOption(body.autoLinkMedia, true);
      autoLinkGuides = parseBoolOption(body.autoLinkGuides, true);
      rawUrl = body.url || "";
    }

    const permission = contentType === "journal" ? "journal:write" : "trips:write";
    const auth = await requireAdminApi(request, { permission });
    if (!auth.ok) return auth.response;
    const locked = await requireBotStudioUnlockedApi(auth.admin.id);
    if (locked) return locked;

    const rl = await checkRateLimit(
      `admin-bot-import:${auth.admin.id}`,
      120,
      15 * 60 * 1000
    );
    if (!rl.allowed) {
      return NextResponse.json(
        { ok: false, error: "Import rate limit reached. Please wait a few minutes." },
        { status: 429 }
      );
    }

    if (uploadedFile) {
      const buffer = Buffer.from(await uploadedFile.arrayBuffer());
      source = extractUploadedFileSource(buffer, uploadedFile.name);
    } else if (rawUrl.trim()) {
      source = await extractWebUrlSource(rawUrl);
    } else {
      return NextResponse.json(
        { ok: false, error: "Provide a PDF/DOCX file or a valid URL." },
        { status: 400 }
      );
    }

    // ─── TRAVEL INFO GUIDE BRANCH ────────────────────────────────────────────
    if (contentType === "guide") {
      const result = await runGuideBotExtraction({
        source,
        tone,
        customTone,
        autoLinkMedia,
      });

      if (mode === "preview") {
        return NextResponse.json({ ok: true, mode: "preview", contentType, ...result });
      }

      const g = result.guide;
      const baseSlug = slugify(g.slug || g.title) || `guide-${Date.now()}`;
      const existing = await prisma.travelInfoPage.findUnique({
        where: { slug: baseSlug },
        select: { id: true, title: true, slug: true, isPublished: true },
      });

      if (existing) {
        if (duplicatePolicy === "skip") {
          return NextResponse.json({
            ok: true,
            mode: "create_draft",
            contentType,
            action: "skipped",
            reason: `Skipped — travel info guide "${existing.slug}" already exists.`,
            created: { id: existing.id, name: existing.title, slug: existing.slug },
            editHref: "/admin/travel-info",
            readinessScore: result.readinessScore,
            readinessChecks: result.readinessChecks,
            missingRequired: result.missingRequired,
            reviewFlags: result.reviewFlags,
            warnings: result.warnings,
            linkedImagesCount: result.linkedImagesCount,
            linkedGuidesCount: 0,
          });
        }

        if (duplicatePolicy === "update_draft") {
          if (existing.isPublished) {
            return NextResponse.json({
              ok: true,
              mode: "create_draft",
              contentType,
              action: "skipped",
              reason: `Skipped — "${existing.slug}" is already published (protected from overwrite).`,
              created: { id: existing.id, name: existing.title, slug: existing.slug },
              editHref: "/admin/travel-info",
              readinessScore: result.readinessScore,
              readinessChecks: result.readinessChecks,
              missingRequired: result.missingRequired,
              reviewFlags: result.reviewFlags,
              warnings: result.warnings,
              linkedImagesCount: result.linkedImagesCount,
              linkedGuidesCount: 0,
            });
          }

          const updated = await prisma.travelInfoPage.update({
            where: { id: existing.id },
            data: {
              navLabel: g.title.slice(0, 72),
              eyebrow: g.location || "Travel Info",
              title: g.title,
              subtitle: g.subtitle,
              heroImage: g.heroImage,
              content: g.content,
              metaTitle: g.metaTitle || null,
              metaDescription: g.metaDescription || null,
            },
            select: { id: true, title: true, slug: true },
          });
          revalidateTravelInfoPages(updated.slug);

          return NextResponse.json({
            ok: true,
            mode: "create_draft",
            contentType,
            action: "updated",
            created: { id: updated.id, name: updated.title, slug: updated.slug },
            editHref: "/admin/travel-info",
            readinessScore: result.readinessScore,
            readinessChecks: result.readinessChecks,
            missingRequired: result.missingRequired,
            reviewFlags: result.reviewFlags,
            warnings: result.warnings,
            linkedImagesCount: result.linkedImagesCount,
            linkedGuidesCount: 0,
          });
        }
      }

      const uniqueSlug = await resolveUniqueSlug(baseSlug, async (cand) =>
        Boolean(
          await prisma.travelInfoPage.findUnique({
            where: { slug: cand },
            select: { id: true },
          })
        )
      );

      const maxSort = await prisma.travelInfoPage.aggregate({
        _max: { sortOrder: true },
      });

      const created = await prisma.travelInfoPage.create({
        data: {
          slug: uniqueSlug,
          navLabel: g.title.slice(0, 72),
          eyebrow: g.location || "Travel Info",
          title: g.title,
          subtitle: g.subtitle,
          heroImage: g.heroImage,
          content: g.content,
          highlights: [] as unknown as Prisma.InputJsonValue,
          showInNav: true,
          isPublished: false,
          sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
          metaTitle: g.metaTitle || null,
          metaDescription: g.metaDescription || null,
        },
        select: { id: true, title: true, slug: true },
      });
      revalidateTravelInfoPages(created.slug);

      return NextResponse.json({
        ok: true,
        mode: "create_draft",
        contentType,
        action: "created",
        created: { id: created.id, name: created.title, slug: created.slug },
        editHref: "/admin/travel-info",
        readinessScore: result.readinessScore,
        readinessChecks: result.readinessChecks,
        missingRequired: result.missingRequired,
        reviewFlags: result.reviewFlags,
        warnings: result.warnings,
        linkedImagesCount: result.linkedImagesCount,
        linkedGuidesCount: 0,
      });
    }

    // ─── JOURNAL / BLOG POST BRANCH ──────────────────────────────────────────
    if (contentType === "journal") {
      const result = await runJournalBotExtraction({
        source,
        tone,
        customTone,
        autoLinkMedia,
      });

      if (mode === "preview") {
        return NextResponse.json({ ok: true, mode: "preview", contentType, ...result });
      }

      const p = result.post;
      const mergedKeywords = Array.from(
        new Set([...(p.focusKeyword ? [p.focusKeyword] : []), ...p.metaKeywords])
      ).slice(0, 20);
      const baseSlug = slugify(p.slug || p.title) || `dispatch-${Date.now()}`;
      const existing = await prisma.journalPost.findUnique({
        where: { slug: baseSlug },
        select: { id: true, title: true, slug: true, isPublished: true },
      });

      if (existing) {
        if (duplicatePolicy === "skip") {
          return NextResponse.json({
            ok: true,
            mode: "create_draft",
            contentType,
            action: "skipped",
            reason: `Skipped — blog post "${existing.slug}" already exists.`,
            created: { id: existing.id, name: existing.title, slug: existing.slug },
            editHref: `/admin/blog/${existing.id}`,
            readinessScore: result.readinessScore,
            readinessChecks: result.readinessChecks,
            missingRequired: result.missingRequired,
            reviewFlags: result.reviewFlags,
            warnings: result.warnings,
            linkedImagesCount: result.linkedImagesCount,
            linkedGuidesCount: 0,
          });
        }

        if (duplicatePolicy === "update_draft") {
          if (existing.isPublished) {
            return NextResponse.json({
              ok: true,
              mode: "create_draft",
              contentType,
              action: "skipped",
              reason: `Skipped — "${existing.slug}" is already published (protected from overwrite).`,
              created: { id: existing.id, name: existing.title, slug: existing.slug },
              editHref: `/admin/blog/${existing.id}`,
              readinessScore: result.readinessScore,
              readinessChecks: result.readinessChecks,
              missingRequired: result.missingRequired,
              reviewFlags: result.reviewFlags,
              warnings: result.warnings,
              linkedImagesCount: result.linkedImagesCount,
              linkedGuidesCount: 0,
            });
          }

          const updated = await prisma.journalPost.update({
            where: { id: existing.id },
            data: {
              title: p.title,
              subtitle: p.subtitle,
              excerpt: p.excerpt,
              content: p.content,
              image: p.image,
              category: p.category,
              tags: p.tags,
              badge: p.category,
              duration: `${p.readingTimeMin} min read`,
              metricValue: p.category,
              readingTimeMin: p.readingTimeMin,
              metaTitle: p.metaTitle || null,
              metaDescription: p.metaDescription || null,
              metaKeywords: mergedKeywords,
            },
            select: { id: true, title: true, slug: true },
          });
          revalidateBlog(updated.slug);

          return NextResponse.json({
            ok: true,
            mode: "create_draft",
            contentType,
            action: "updated",
            created: { id: updated.id, name: updated.title, slug: updated.slug },
            editHref: `/admin/blog/${updated.id}`,
            readinessScore: result.readinessScore,
            readinessChecks: result.readinessChecks,
            missingRequired: result.missingRequired,
            reviewFlags: result.reviewFlags,
            warnings: result.warnings,
            linkedImagesCount: result.linkedImagesCount,
            linkedGuidesCount: 0,
          });
        }
      }

      const uniqueSlug = await resolveUniqueSlug(baseSlug, async (cand) =>
        Boolean(
          await prisma.journalPost.findUnique({
            where: { slug: cand },
            select: { id: true },
          })
        )
      );

      const created = await prisma.journalPost.create({
        data: {
          slug: uniqueSlug,
          dispatchNo: "BLOG",
          title: p.title,
          subtitle: p.subtitle,
          excerpt: p.excerpt || p.title,
          content: p.content,
          image: p.image,
          authorId: auth.admin.id,
          authorName: "Nepal Society Treks Team",
          authorRole: "Mountain Guides",
          category: p.category,
          tags: p.tags,
          badge: p.category,
          badgeType: "blog",
          rating: "5.0",
          ratingCount: "0 logged",
          duration: `${p.readingTimeMin} min read`,
          metricLabel: "Category",
          metricValue: p.category,
          tariff: "",
          logisticsBadge: "",
          readingTimeMin: p.readingTimeMin,
          metaTitle: p.metaTitle || null,
          metaDescription: p.metaDescription || null,
          metaKeywords: mergedKeywords,
          isPublished: false,
        },
        select: { id: true, title: true, slug: true },
      });
      revalidateBlog(created.slug);

      return NextResponse.json({
        ok: true,
        mode: "create_draft",
        contentType,
        action: "created",
        created: { id: created.id, name: created.title, slug: created.slug },
        editHref: `/admin/blog/${created.id}`,
        readinessScore: result.readinessScore,
        readinessChecks: result.readinessChecks,
        missingRequired: result.missingRequired,
        reviewFlags: result.reviewFlags,
        warnings: result.warnings,
        linkedImagesCount: result.linkedImagesCount,
        linkedGuidesCount: 0,
      });
    }

    // ─── TRIP BRANCH (DEFAULT) ───────────────────────────────────────────────
    const siteSetting = await prisma.siteSetting.findUnique({
      where: { id: "default" },
      select: { usdExchangeRate: true },
    });

    const result = await runBotExtraction({
      source,
      tone,
      customTone,
      usdExchangeRate: siteSetting?.usdExchangeRate,
      autoLinkMedia,
      autoLinkGuides,
    });

    if (mode === "preview") {
      return NextResponse.json({
        ok: true,
        mode: "preview",
        contentType,
        ...result,
      });
    }

    const [countries, regions, categories] = await Promise.all([
      prisma.destinationCountry.findMany({
        select: { slug: true, name: true },
      }),
      prisma.destinationRegion.findMany({
        select: { slug: true, name: true, countrySlug: true },
      }),
      prisma.tripCategory.findMany({
        select: { slug: true, name: true },
      }),
    ]);

    const t = result.trip;
    const countryHit =
      countries.find(
        (c) =>
          normName(c.name) === normName(t.countryName) ||
          normName(c.slug) === normName(t.countryName)
      ) ?? countries[0];

    if (!countryHit) {
      return NextResponse.json(
        { ok: false, error: "No destination countries exist in taxonomy." },
        { status: 400 }
      );
    }

    const regionTarget = normName(t.regionName)
      .replace(/\b(region|valley|area)\b/g, "")
      .trim();
    const regionHit = regionTarget
      ? regions.find((r) => {
          if (r.countrySlug !== countryHit.slug) return false;
          const rName = normName(r.name)
            .replace(/\b(region|valley|area)\b/g, "")
            .trim();
          return (
            rName === regionTarget ||
            normName(r.slug) === regionTarget ||
            rName.includes(regionTarget) ||
            regionTarget.includes(rName)
          );
        })
      : undefined;

    const categorySlugs: string[] = [];
    for (const cn of t.categoryNames) {
      const target = normName(cn);
      const hit = categories.find((c) => {
        const cName = normName(c.name);
        return (
          cName === target ||
          normName(c.slug) === target ||
          cName.includes(target) ||
          target.includes(cName)
        );
      });
      if (hit && !categorySlugs.includes(hit.slug)) {
        categorySlugs.push(hit.slug);
      }
    }

    const tripBaseSlug = slugify(t.slug || t.name || "draft-trip") || `draft-trip-${Date.now()}`;
    const existingTrip = await prisma.trip.findUnique({
      where: { slug: tripBaseSlug },
      select: { id: true, name: true, slug: true, isPublished: true },
    });

    const customSectionsWithIds = t.customSections.map((sec, idx) => ({
      id: `bot-sec-${idx + 1}`,
      ...sec,
    }));
    const includeGroupsWithIds = t.includeGroups.map((grp, idx) => ({
      id: `bot-inc-${idx + 1}`,
      ...grp,
    }));
    const excludeGroupsWithIds = t.excludeGroups.map((grp, idx) => ({
      id: `bot-exc-${idx + 1}`,
      ...grp,
    }));

    const tripFields = {
      name: t.name || "Untitled Imported Trip",
      country: countryHit.slug,
      categories: categorySlugs,
      region: regionHit?.slug ?? null,
      area: t.area || t.regionName || "",
      image: t.heroImage || "/images/trips/everest.jpg",
      gallery: t.gallery ?? [],
      days: Math.max(1, Number.parseInt(t.days || "1", 10) || 1),
      maxAltitude: Math.max(0, Number.parseInt(t.maxAltitude || "0", 10) || 0),
      difficulty: t.difficulty || "Moderate",
      price: Math.max(0, Number.parseInt(t.price || "0", 10) || 0),
      priceUsd: t.priceUsd ? Number.parseInt(t.priceUsd, 10) : null,
      priceEur: t.priceEur ? Number.parseInt(t.priceEur, 10) : null,
      priceCurrencyDisplay: t.priceCurrencyDisplay || "NPR",
      groupMax: Math.max(1, Number.parseInt(t.groupMax || "12", 10) || 12),
      seasonMonths: t.seasonMonths,
      startPoint: t.startPoint || "Kathmandu",
      endPoint: t.endPoint || "Kathmandu",
      tagline: t.tagline,
      overview: t.overview,
      itineraryIntro: t.itineraryIntro || null,
      highlights: t.highlights,
      includes: t.includesFlat,
      excludes: t.excludesFlat,
      gearList: t.gearList,
      accommodationSummary: t.accommodationSummary || null,
      mealsSummary: t.mealsSummary || null,
      transportSummary: t.transportSummary || null,
      weatherLocation: t.weatherLocation || null,
      weatherLat: t.weatherLat ? Number(t.weatherLat) : null,
      weatherLon: t.weatherLon ? Number(t.weatherLon) : null,
      customSections: customSectionsWithIds as unknown as Prisma.InputJsonValue,
      includeGroups: includeGroupsWithIds as unknown as Prisma.InputJsonValue,
      excludeGroups: excludeGroupsWithIds as unknown as Prisma.InputJsonValue,
      priceTiers: t.priceTiers.map((tier) => ({
        minGroup: Number(tier.minGroup) || 1,
        maxGroup: Number(tier.maxGroup) || 1,
        label: tier.label,
        price: Number(tier.price) || 0,
        priceUsd: tier.priceUsd ? Number(tier.priceUsd) : null,
        ...(tier.priceEur ? { priceEur: Number(tier.priceEur) } : {}),
      })),
      badge: t.badge || null,
      metaTitle: t.metaTitle || null,
      metaDescription: t.metaDescription || null,
      metaKeywords: t.metaKeywords,
      focusKeyword: t.focusKeyword || null,
    };

    const itineraryRows = t.itinerary.map((d, idx) => ({
      dayOrder: idx + 1,
      dayLabel: d.dayLabel || `Day ${idx + 1}`,
      title: d.title || `Stage ${idx + 1}`,
      altitude: Number.parseInt(d.altitude || "0", 10) || 0,
      note: d.note || null,
      meals: d.meals || null,
      accommodation: d.accommodation || null,
      distanceKm: d.distanceKm ? Number(d.distanceKm) : null,
      durationHrs: d.durationHrs || null,
      transport: d.transport || null,
      image: d.image || null,
      guideLabel: d.guideLabel || null,
      guideUrl: d.guideUrl || null,
    }));

    const faqRows = t.faqs.map((f, idx) => ({
      sortOrder: idx + 1,
      question: f.question,
      answer: f.answer,
    }));

    const departureRows = t.departures
      .map((dep) => {
        const start = new Date(dep.startDate);
        if (Number.isNaN(start.getTime())) return null;
        const end = dep.endDate ? new Date(dep.endDate) : null;
        return {
          startDate: start,
          endDate: end && !Number.isNaN(end.getTime()) ? end : null,
          status: (["OPEN", "LIMITED", "GUARANTEED", "SOLD_OUT", "CANCELLED"].includes(dep.status)
            ? dep.status
            : "OPEN") as "OPEN" | "LIMITED" | "GUARANTEED" | "SOLD_OUT" | "CANCELLED",
          seatsTotal: Math.max(1, Number.parseInt(dep.seatsTotal || "8", 10) || 8),
          priceOverride: dep.priceOverride ? Number.parseInt(dep.priceOverride, 10) : null,
          notes: dep.notes || null,
        };
      })
      .filter((d): d is NonNullable<typeof d> => d !== null);

    const reviewRows = t.reviews.map((rev) => {
      const parsedDate = rev.tripDate ? new Date(rev.tripDate) : null;
      return {
        authorName: rev.authorName,
        authorCountry: rev.authorCountry || null,
        rating: Math.max(1, Math.min(5, Number.parseInt(rev.rating || "5", 10) || 5)),
        title: rev.title || null,
        comment: rev.comment,
        tripDate: parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : null,
        verified: true,
        isPublished: true,
      };
    });

    if (existingTrip) {
      if (duplicatePolicy === "skip") {
        return NextResponse.json({
          ok: true,
          mode: "create_draft",
          contentType,
          action: "skipped",
          reason: `Skipped — trip "${existingTrip.slug}" already exists.`,
          created: { id: existingTrip.id, name: existingTrip.name, slug: existingTrip.slug },
          editHref: `/admin/trips/${existingTrip.id}`,
          readinessScore: result.readinessScore,
          readinessChecks: result.readinessChecks,
          missingRequired: result.missingRequired,
          reviewFlags: result.reviewFlags,
          warnings: result.warnings,
          linkedGuidesCount: result.linkedGuidesCount,
          linkedImagesCount: result.linkedImagesCount,
        });
      }

      if (duplicatePolicy === "update_draft") {
        if (existingTrip.isPublished) {
          return NextResponse.json({
            ok: true,
            mode: "create_draft",
            contentType,
            action: "skipped",
            reason: `Skipped — "${existingTrip.slug}" is already published (protected from overwrite).`,
            created: { id: existingTrip.id, name: existingTrip.name, slug: existingTrip.slug },
            editHref: `/admin/trips/${existingTrip.id}`,
            readinessScore: result.readinessScore,
            readinessChecks: result.readinessChecks,
            missingRequired: result.missingRequired,
            reviewFlags: result.reviewFlags,
            warnings: result.warnings,
            linkedGuidesCount: result.linkedGuidesCount,
            linkedImagesCount: result.linkedImagesCount,
          });
        }

        const updated = await prisma.$transaction(async (tx) => {
          await tx.tripItineraryDay.deleteMany({ where: { tripId: existingTrip.id } });
          await tx.tripFaq.deleteMany({ where: { tripId: existingTrip.id } });
          await tx.tripDeparture.deleteMany({ where: { tripId: existingTrip.id } });
          await tx.tripReview.deleteMany({ where: { tripId: existingTrip.id } });
          return tx.trip.update({
            where: { id: existingTrip.id },
            data: {
              ...tripFields,
              itinerary: { create: itineraryRows },
              faqs: { create: faqRows },
              ...(departureRows.length > 0 ? { departures: { create: departureRows } } : {}),
              ...(reviewRows.length > 0 ? { reviews: { create: reviewRows } } : {}),
            },
            select: { id: true, name: true, slug: true },
          });
        });

        revalidatePublicCatalog([`/destinations/${updated.slug}`]);
        return NextResponse.json({
          ok: true,
          mode: "create_draft",
          contentType,
          action: "updated",
          created: updated,
          editHref: `/admin/trips/${updated.id}`,
          readinessScore: result.readinessScore,
          readinessChecks: result.readinessChecks,
          missingRequired: result.missingRequired,
          reviewFlags: result.reviewFlags,
          warnings: result.warnings,
          linkedGuidesCount: result.linkedGuidesCount,
          linkedImagesCount: result.linkedImagesCount,
        });
      }
    }

    const uniqueSlug = await resolveUniqueSlug(tripBaseSlug, async (cand) =>
      Boolean(
        await prisma.trip.findUnique({
          where: { slug: cand },
          select: { id: true },
        })
      )
    );

    const created = await prisma.trip.create({
      data: {
        slug: uniqueSlug,
        ...tripFields,
        isPublished: false,
        itinerary: { create: itineraryRows },
        faqs: { create: faqRows },
        ...(departureRows.length > 0 ? { departures: { create: departureRows } } : {}),
        ...(reviewRows.length > 0 ? { reviews: { create: reviewRows } } : {}),
      },
      select: { id: true, name: true, slug: true },
    });

    revalidatePublicCatalog([`/destinations/${created.slug}`]);

    return NextResponse.json({
      ok: true,
      mode: "create_draft",
      contentType,
      action: "created",
      created,
      editHref: `/admin/trips/${created.id}`,
      readinessScore: result.readinessScore,
      readinessChecks: result.readinessChecks,
      missingRequired: result.missingRequired,
      reviewFlags: result.reviewFlags,
      warnings: result.warnings,
      linkedGuidesCount: result.linkedGuidesCount,
      linkedImagesCount: result.linkedImagesCount,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to extract trip content.";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
