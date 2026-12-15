import "server-only";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import {
  revalidateBlog,
  revalidateCompanyPages,
  revalidateFaqs,
  revalidatePublicCatalog,
  revalidateTravelInfoPages,
  slugify,
} from "@/lib/admin-cache";
import type {
  BotCommitResult,
  BotExtractedItem,
  DuplicatePolicy,
} from "@/lib/trip-import/botTypes";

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

function safeParseDate(raw: string): Date | null {
  if (!raw?.trim()) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export async function commitSingleExtractedItem(params: {
  item: BotExtractedItem;
  duplicatePolicy: DuplicatePolicy;
  adminUserId: string;
  publishNow?: boolean;
}): Promise<BotCommitResult> {
  const { item, duplicatePolicy, adminUserId } = params;
  const publishNow = Boolean(params.publishNow);

  try {
    // ─── 1. TRIP (Draft or Publish Live) ─────────────────────────────────────
    if (item.payload.kind === "trip") {
      const t = item.payload.data;

      const [countries, regions, categories] = await Promise.all([
        prisma.destinationCountry.findMany({ select: { slug: true, name: true } }),
        prisma.destinationRegion.findMany({
          select: { slug: true, name: true, countrySlug: true },
        }),
        prisma.tripCategory.findMany({ select: { slug: true, name: true } }),
      ]);

      const countryHit =
        countries.find(
          (c) =>
            normName(c.name) === normName(t.countryName) ||
            normName(c.slug) === normName(t.countryName)
        ) ?? countries[0];

      if (!countryHit) {
        return {
          itemId: item.itemId,
          targetType: "trip",
          action: "error",
          name: item.title,
          slug: item.slug,
          editHref: "/admin/trips",
          error: "No destination countries exist in taxonomy.",
        };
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

      const baseSlug = slugify(t.slug || t.name || "draft-trip") || `draft-trip-${Date.now()}`;
      const existing = await prisma.trip.findUnique({
        where: { slug: baseSlug },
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
          const start = safeParseDate(dep.startDate);
          if (!start) return null;
          const end = safeParseDate(dep.endDate);
          const validStatus = (
            ["OPEN", "LIMITED", "GUARANTEED", "SOLD_OUT", "CANCELLED"] as const
          ).includes(dep.status as "OPEN")
            ? (dep.status as "OPEN" | "LIMITED" | "GUARANTEED" | "SOLD_OUT" | "CANCELLED")
            : "OPEN";
          return {
            startDate: start,
            endDate: end,
            status: validStatus,
            seatsTotal: Math.max(1, Number.parseInt(dep.seatsTotal || "8", 10) || 8),
            priceOverride: dep.priceOverride
              ? Number.parseInt(dep.priceOverride, 10)
              : null,
            notes: dep.notes || null,
          };
        })
        .filter((d): d is NonNullable<typeof d> => d !== null);

      const reviewRows = t.reviews.map((rev) => ({
        authorName: rev.authorName,
        authorCountry: rev.authorCountry || null,
        rating: Math.max(1, Math.min(5, Number.parseInt(rev.rating || "5", 10) || 5)),
        title: rev.title || null,
        comment: rev.comment,
        tripDate: safeParseDate(rev.tripDate),
        verified: true,
        isPublished: true,
      }));

      if (existing) {
        if (duplicatePolicy === "skip") {
          return {
            itemId: item.itemId,
            targetType: "trip",
            action: "skipped",
            recordId: existing.id,
            name: existing.name,
            slug: existing.slug,
            editHref: `/admin/trips/${existing.id}`,
            reason: `Trip "${existing.slug}" already exists.`,
          };
        }

        if (duplicatePolicy === "update_draft") {
          if (existing.isPublished) {
            return {
              itemId: item.itemId,
              targetType: "trip",
              action: "skipped",
              recordId: existing.id,
              name: existing.name,
              slug: existing.slug,
              editHref: `/admin/trips/${existing.id}`,
              reason: `Trip "${existing.slug}" is already published (protected from overwrite).`,
            };
          }

          const updated = await prisma.$transaction(async (tx) => {
            await tx.tripItineraryDay.deleteMany({ where: { tripId: existing.id } });
            await tx.tripFaq.deleteMany({ where: { tripId: existing.id } });
            await tx.tripDeparture.deleteMany({ where: { tripId: existing.id } });
            await tx.tripReview.deleteMany({ where: { tripId: existing.id } });
            return tx.trip.update({
              where: { id: existing.id },
              data: {
                ...tripFields,
                ...(publishNow ? { isPublished: true } : {}),
                itinerary: { create: itineraryRows },
                faqs: { create: faqRows },
                ...(departureRows.length > 0
                  ? { departures: { create: departureRows } }
                  : {}),
                ...(reviewRows.length > 0
                  ? { reviews: { create: reviewRows } }
                  : {}),
              },
              select: { id: true, name: true, slug: true, isPublished: true },
            });
          });
          revalidatePublicCatalog([`/destinations/${updated.slug}`]);
          return {
            itemId: item.itemId,
            targetType: "trip",
            action: "updated",
            recordId: updated.id,
            published: updated.isPublished,
            name: updated.name,
            slug: updated.slug,
            editHref: `/admin/trips/${updated.id}`,
          };
        }
      }

      const uniqueSlug = await resolveUniqueSlug(baseSlug, async (cand) =>
        Boolean(await prisma.trip.findUnique({ where: { slug: cand }, select: { id: true } }))
      );

      const created = await prisma.trip.create({
        data: {
          slug: uniqueSlug,
          ...tripFields,
          isPublished: publishNow,
          itinerary: { create: itineraryRows },
          faqs: { create: faqRows },
          ...(departureRows.length > 0
            ? { departures: { create: departureRows } }
            : {}),
          ...(reviewRows.length > 0 ? { reviews: { create: reviewRows } } : {}),
        },
        select: { id: true, name: true, slug: true, isPublished: true },
      });
      revalidatePublicCatalog([`/destinations/${created.slug}`]);
      return {
        itemId: item.itemId,
        targetType: "trip",
        action: "created",
        recordId: created.id,
        published: created.isPublished,
        name: created.name,
        slug: created.slug,
        editHref: `/admin/trips/${created.id}`,
      };
    }

    // ─── 2. REGION EDITORIAL GUIDE ───────────────────────────────────────────
    if (item.payload.kind === "region_guide") {
      const rg = item.payload.data;
      const regions = await prisma.destinationRegion.findMany({
        select: { id: true, slug: true, name: true, blurb: true, guideContent: true },
      });

      const targetNorm = normName(rg.regionName)
        .replace(/\b(region|valley|area|trekking)\b/g, "")
        .trim();
      const slugNorm = normName(rg.regionSlugHint);

      const matched = regions.find((r) => {
        const rName = normName(r.name)
          .replace(/\b(region|valley|area|trekking)\b/g, "")
          .trim();
        return (
          normName(r.slug) === slugNorm ||
          rName === targetNorm ||
          (targetNorm.length >= 4 && (rName.includes(targetNorm) || targetNorm.includes(rName)))
        );
      });

      if (!matched) {
        return {
          itemId: item.itemId,
          targetType: "region_guide",
          action: "skipped",
          name: rg.guideTitle,
          slug: rg.regionSlugHint,
          editHref: "/admin/taxonomy",
          reason: `No existing region matched "${rg.regionName}". Create the region in Countries & Regions first.`,
        };
      }

      if (duplicatePolicy === "skip" && matched.guideContent.trim().length > 50) {
        return {
          itemId: item.itemId,
          targetType: "region_guide",
          action: "skipped",
          recordId: matched.id,
          name: matched.name,
          slug: matched.slug,
          editHref: "/admin/taxonomy",
          reason: `Region "${matched.name}" already has a trail guide.`,
        };
      }

      const updated = await prisma.destinationRegion.update({
        where: { id: matched.id },
        data: {
          guideTitle: rg.guideTitle,
          guideContent: rg.guideContent,
          ...(!matched.blurb.trim() && rg.blurb ? { blurb: rg.blurb } : {}),
        },
        select: { id: true, slug: true, name: true },
      });

      revalidatePublicCatalog([`/destinations/region/${updated.slug}`]);
      return {
        itemId: item.itemId,
        targetType: "region_guide",
        action: "updated",
        recordId: updated.id,
        published: true,
        name: `${updated.name} — ${rg.guideTitle}`,
        slug: updated.slug,
        editHref: "/admin/taxonomy",
      };
    }

    // ─── 3. TRAVEL INFO PAGE ─────────────────────────────────────────────────
    if (item.payload.kind === "travel_info") {
      const g = item.payload.data;
      const baseSlug = slugify(g.slug || g.title) || `travel-info-${Date.now()}`;
      const existing = await prisma.travelInfoPage.findUnique({
        where: { slug: baseSlug },
        select: { id: true, title: true, slug: true, isPublished: true },
      });

      if (existing) {
        if (duplicatePolicy === "skip") {
          return {
            itemId: item.itemId,
            targetType: "travel_info",
            action: "skipped",
            recordId: existing.id,
            name: existing.title,
            slug: existing.slug,
            editHref: "/admin/travel-info",
            reason: `Travel Info page "${existing.slug}" already exists.`,
          };
        }
        if (duplicatePolicy === "update_draft") {
          if (existing.isPublished) {
            return {
              itemId: item.itemId,
              targetType: "travel_info",
              action: "skipped",
              recordId: existing.id,
              name: existing.title,
              slug: existing.slug,
              editHref: "/admin/travel-info",
              reason: `Travel Info page "${existing.slug}" is published (protected).`,
            };
          }
          const updated = await prisma.travelInfoPage.update({
            where: { id: existing.id },
            data: {
              navLabel: (g.navLabel || g.title).slice(0, 72),
              eyebrow: g.location || "Travel Info",
              title: g.title,
              subtitle: g.subtitle,
              heroImage: g.heroImage,
              content: g.content,
              metaTitle: g.metaTitle || null,
              metaDescription: g.metaDescription || null,
              ...(publishNow ? { isPublished: true } : {}),
            },
            select: { id: true, title: true, slug: true, isPublished: true },
          });
          revalidateTravelInfoPages(updated.slug);
          return {
            itemId: item.itemId,
            targetType: "travel_info",
            action: "updated",
            recordId: updated.id,
            published: updated.isPublished,
            name: updated.title,
            slug: updated.slug,
            editHref: "/admin/travel-info",
          };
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
          navLabel: (g.navLabel || g.title).slice(0, 72),
          eyebrow: g.location || "Travel Info",
          title: g.title,
          subtitle: g.subtitle,
          heroImage: g.heroImage,
          content: g.content,
          highlights: [] as unknown as Prisma.InputJsonValue,
          showInNav: true,
          isPublished: publishNow,
          sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
          metaTitle: g.metaTitle || null,
          metaDescription: g.metaDescription || null,
        },
        select: { id: true, title: true, slug: true, isPublished: true },
      });
      revalidateTravelInfoPages(created.slug);
      return {
        itemId: item.itemId,
        targetType: "travel_info",
        action: "created",
        recordId: created.id,
        published: created.isPublished,
        name: created.title,
        slug: created.slug,
        editHref: "/admin/travel-info",
      };
    }

    // ─── 4. COMPANY PAGE ─────────────────────────────────────────────────────
    if (item.payload.kind === "company_page") {
      const c = item.payload.data;
      const baseSlug = slugify(c.slug || c.title) || `company-${Date.now()}`;
      const existing = await prisma.companyPage.findUnique({
        where: { slug: baseSlug },
        select: { id: true, title: true, slug: true, isPublished: true },
      });

      if (existing) {
        if (duplicatePolicy === "skip") {
          return {
            itemId: item.itemId,
            targetType: "company_page",
            action: "skipped",
            recordId: existing.id,
            name: existing.title,
            slug: existing.slug,
            editHref: "/admin/company",
            reason: `Company page "${existing.slug}" already exists.`,
          };
        }
        if (duplicatePolicy === "update_draft") {
          if (existing.isPublished) {
            return {
              itemId: item.itemId,
              targetType: "company_page",
              action: "skipped",
              recordId: existing.id,
              name: existing.title,
              slug: existing.slug,
              editHref: "/admin/company",
              reason: `Company page "${existing.slug}" is published (protected).`,
            };
          }
          const updated = await prisma.companyPage.update({
            where: { id: existing.id },
            data: {
              navLabel: (c.navLabel || c.title).slice(0, 72),
              eyebrow: c.eyebrow || "Company",
              title: c.title,
              subtitle: c.subtitle,
              heroImage: c.heroImage,
              content: c.content,
              metaTitle: c.metaTitle || null,
              metaDescription: c.metaDescription || null,
              ...(publishNow ? { isPublished: true } : {}),
            },
            select: { id: true, title: true, slug: true, isPublished: true },
          });
          revalidateCompanyPages(updated.slug);
          return {
            itemId: item.itemId,
            targetType: "company_page",
            action: "updated",
            recordId: updated.id,
            published: updated.isPublished,
            name: updated.title,
            slug: updated.slug,
            editHref: "/admin/company",
          };
        }
      }

      const uniqueSlug = await resolveUniqueSlug(baseSlug, async (cand) =>
        Boolean(
          await prisma.companyPage.findUnique({
            where: { slug: cand },
            select: { id: true },
          })
        )
      );
      const maxSort = await prisma.companyPage.aggregate({
        _max: { sortOrder: true },
      });
      const created = await prisma.companyPage.create({
        data: {
          slug: uniqueSlug,
          navLabel: (c.navLabel || c.title).slice(0, 72),
          eyebrow: c.eyebrow || "Company",
          title: c.title,
          subtitle: c.subtitle,
          heroImage: c.heroImage,
          content: c.content,
          highlights: [] as unknown as Prisma.InputJsonValue,
          showInNav: true,
          isPublished: publishNow,
          sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
          metaTitle: c.metaTitle || null,
          metaDescription: c.metaDescription || null,
        },
        select: { id: true, title: true, slug: true, isPublished: true },
      });
      revalidateCompanyPages(created.slug);
      return {
        itemId: item.itemId,
        targetType: "company_page",
        action: "created",
        recordId: created.id,
        published: created.isPublished,
        name: created.title,
        slug: created.slug,
        editHref: "/admin/company",
      };
    }

    // ─── 5. SITE FAQs ────────────────────────────────────────────────────────
    if (item.payload.kind === "site_faq") {
      const faqItems = item.payload.data.items;
      const existingFaqs = await prisma.siteFaq.findMany({
        select: { question: true },
      });
      const existingQuestions = new Set(
        existingFaqs.map((f) => normName(f.question))
      );
      const maxSort = await prisma.siteFaq.aggregate({
        _max: { sortOrder: true },
      });
      let nextOrder = (maxSort._max.sortOrder ?? 0) + 1;
      const createdIds: string[] = [];

      for (const f of faqItems) {
        if (existingQuestions.has(normName(f.question))) continue;
        existingQuestions.add(normName(f.question));
        const row = await prisma.siteFaq.create({
          data: {
            question: f.question,
            answer: f.answer,
            category: f.category || "General",
            sortOrder: nextOrder++,
            isPublished: publishNow,
          },
          select: { id: true },
        });
        createdIds.push(row.id);
      }

      revalidateFaqs();
      return {
        itemId: item.itemId,
        targetType: "site_faq",
        action: createdIds.length > 0 ? "created" : "skipped",
        recordIds: createdIds,
        published: publishNow,
        name: `${createdIds.length} FAQ${createdIds.length === 1 ? "" : "s"} ${publishNow ? "published" : "saved"}`,
        slug: "faqs",
        editHref: "/admin/faqs",
        reason:
          createdIds.length === 0
            ? "All extracted FAQs already existed in Site FAQs."
            : undefined,
      };
    }

    // ─── 6. BLOG / JOURNAL POST ──────────────────────────────────────────────
    if (item.payload.kind === "blog") {
      const p = item.payload.data;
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
          return {
            itemId: item.itemId,
            targetType: "blog",
            action: "skipped",
            recordId: existing.id,
            name: existing.title,
            slug: existing.slug,
            editHref: `/admin/blog/${existing.id}`,
            reason: `Blog post "${existing.slug}" already exists.`,
          };
        }
        if (duplicatePolicy === "update_draft") {
          if (existing.isPublished) {
            return {
              itemId: item.itemId,
              targetType: "blog",
              action: "skipped",
              recordId: existing.id,
              name: existing.title,
              slug: existing.slug,
              editHref: `/admin/blog/${existing.id}`,
              reason: `Blog post "${existing.slug}" is published (protected).`,
            };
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
              ...(publishNow ? { isPublished: true } : {}),
            },
            select: { id: true, title: true, slug: true, isPublished: true },
          });
          revalidateBlog(updated.slug);
          return {
            itemId: item.itemId,
            targetType: "blog",
            action: "updated",
            recordId: updated.id,
            published: updated.isPublished,
            name: updated.title,
            slug: updated.slug,
            editHref: `/admin/blog/${updated.id}`,
          };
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
          authorId: adminUserId,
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
          isPublished: publishNow,
        },
        select: { id: true, title: true, slug: true, isPublished: true },
      });
      revalidateBlog(created.slug);
      return {
        itemId: item.itemId,
        targetType: "blog",
        action: "created",
        recordId: created.id,
        published: created.isPublished,
        name: created.title,
        slug: created.slug,
        editHref: `/admin/blog/${created.id}`,
      };
    }

    return {
      itemId: item.itemId,
      targetType: item.targetType,
      action: "error",
      name: item.title,
      slug: item.slug,
      editHref: "/admin/bot",
      error: "Unsupported content item kind.",
    };
  } catch (err) {
    return {
      itemId: item.itemId,
      targetType: item.targetType,
      action: "error",
      name: item.title,
      slug: item.slug,
      editHref: "/admin/bot",
      error: err instanceof Error ? err.message : "Failed to save draft.",
    };
  }
}

export async function commitSelectedExtractedItems(params: {
  items: BotExtractedItem[];
  selectedItemIds?: string[];
  duplicatePolicy: DuplicatePolicy;
  adminUserId: string;
  publishNow?: boolean;
}): Promise<BotCommitResult[]> {
  const selectedSet = params.selectedItemIds
    ? new Set(params.selectedItemIds)
    : null;
  const targets = selectedSet
    ? params.items.filter((i) => selectedSet.has(i.itemId))
    : params.items;

  const results: BotCommitResult[] = [];
  for (const item of targets) {
    const res = await commitSingleExtractedItem({
      item,
      duplicatePolicy: params.duplicatePolicy,
      adminUserId: params.adminUserId,
      publishNow: params.publishNow,
    });
    results.push(res);
  }
  return results;
}

/**
 * Safely rolls back ONLY records newly CREATED by a bot import job (leaving
 * pre-existing records that were updated or skipped untouched).
 */
export async function rollbackCreatedRecords(
  savedResults: BotCommitResult[]
): Promise<{ deletedCount: number; protectedCount: number }> {
  let deletedCount = 0;
  let protectedCount = 0;
  let touchedTrips = false;
  let touchedTravelInfo = false;
  let touchedCompany = false;
  let touchedFaqs = false;
  let touchedBlog = false;

  for (const res of savedResults) {
    if (res.action !== "created") {
      protectedCount += 1;
      continue;
    }

    try {
      if (res.targetType === "trip" && res.recordId) {
        const del = await prisma.trip.deleteMany({ where: { id: res.recordId } });
        deletedCount += del.count;
        touchedTrips = true;
      } else if (res.targetType === "travel_info" && res.recordId) {
        const del = await prisma.travelInfoPage.deleteMany({
          where: { id: res.recordId },
        });
        deletedCount += del.count;
        touchedTravelInfo = true;
      } else if (res.targetType === "company_page" && res.recordId) {
        const del = await prisma.companyPage.deleteMany({
          where: { id: res.recordId },
        });
        deletedCount += del.count;
        touchedCompany = true;
      } else if (res.targetType === "site_faq" && res.recordIds?.length) {
        const del = await prisma.siteFaq.deleteMany({
          where: { id: { in: res.recordIds } },
        });
        deletedCount += del.count;
        touchedFaqs = true;
      } else if (res.targetType === "blog" && res.recordId) {
        const del = await prisma.journalPost.deleteMany({
          where: { id: res.recordId },
        });
        deletedCount += del.count;
        touchedBlog = true;
      }
    } catch {
      // Skip if record already deleted or referenced by a booking
    }
  }

  if (touchedTrips) revalidatePublicCatalog();
  if (touchedTravelInfo) revalidateTravelInfoPages();
  if (touchedCompany) revalidateCompanyPages();
  if (touchedFaqs) revalidateFaqs();
  if (touchedBlog) revalidateBlog();

  return { deletedCount, protectedCount };
}
