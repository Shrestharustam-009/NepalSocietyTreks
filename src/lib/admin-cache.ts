import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

export function revalidatePublicCatalog(extraPaths: string[] = []): void {
  revalidateTag("taxonomy", { expire: 0 });
  revalidateTag("trips", { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/destinations");
  revalidatePath("/sitemap.xml");
  for (const path of extraPaths) {
    if (path && path.startsWith("/")) {
      revalidatePath(path);
    }
  }
}

export function revalidateSeoAndSettings(extraPaths: string[] = []): void {
  revalidateTag("settings", { expire: 0 });
  revalidateTag("seo", { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
  for (const path of extraPaths) {
    if (path && path.startsWith("/")) {
      revalidatePath(path);
    }
  }
}

export function revalidateHomepage(): void {
  revalidateTag("homepage", { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/");
}

export function revalidateCompanyCertificates(): void {
  revalidateTag("company-certificates", { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/about");
  revalidatePath("/company/legal-documents");
}

export function revalidateCompanyPages(slug?: string): void {
  revalidateTag("company-pages", { expire: 0 });
  if (slug) {
    revalidateTag(`company-page-${slug}`, { expire: 0 });
    revalidatePath(`/company/${slug}`);
  }
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/company/legal-documents");
  revalidatePath("/sitemap.xml");
}

export function revalidateTravelInfoPages(slug?: string): void {
  revalidateTag("travel-info-pages", { expire: 0 });
  if (slug) {
    revalidateTag(`travel-info-page-${slug}`, { expire: 0 });
    revalidatePath(`/travel-info/${slug}`);
  }
  revalidatePath("/", "layout");
  revalidatePath("/travel-info");
  revalidatePath("/sitemap.xml");
}

export function revalidateFaqs(): void {
  revalidateTag("site-faqs", { expire: 0 });
  revalidatePath("/");
}

export function revalidateBlog(slug?: string): void {
  revalidateTag("journal", { expire: 0 });
  if (slug) {
    revalidateTag(`journal-${slug}`, { expire: 0 });
  }
  revalidatePath("/");
  revalidatePath("/blog");
  if (slug) {
    revalidatePath(`/blog/${slug}`);
  }
  revalidatePath("/sitemap.xml");
}
