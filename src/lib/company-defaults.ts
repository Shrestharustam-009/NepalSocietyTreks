import prisma from "@/lib/prisma";
import type { CompanyPageHighlightDTO } from "@/lib/types";

export interface DefaultCompanyPageSeed {
  slug: string;
  navLabel: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  content: string;
  heroImage: string | null;
  highlights: CompanyPageHighlightDTO[];
  isLegalDocs: boolean;
  showInNav: boolean;
  isPublished: boolean;
  sortOrder: number;
  metaTitle: string;
  metaDescription: string;
}

export const DEFAULT_COMPANY_PAGES: DefaultCompanyPageSeed[] = [
  {
    slug: "about-us",
    navLabel: "About Us",
    eyebrow: "Our Heritage & Story",
    title: "About Nepal Society Treks",
    subtitle:
      "Kathmandu-based mountain outfitters crafting safe, authentic Himalayan journeys led by licensed local Sherpa and trekking guides.",
    heroImage: "/images/about-himalayan-trail.jpg",
    content: `## Who We Are

Founded in Thamel, Kathmandu by experienced Himalayan trekking leaders, **Nepal Society Treks** pairs bilingual mountain hospitality with deep regional trail knowledge across Nepal, Tibet, and Bhutan.

We run every expedition and teahouse trek directly through our own local crew — never outsourced to anonymous brokers. From airport welcome to post-trek debriefing in Kathmandu, our office handles permits, domestic mountain flights, acclimatization schedules, and emergency contingency planning with total transparency.

## How We Operate

- **Licensed Local Crew**: All lead guides hold Nepal Academy of Tourism and Hotel Management (NATHM) and TAAN certifications alongside wilderness first-aid training.
- **Thoughtful Pacing**: We build realistic acclimatization rest days into every high-altitude itinerary rather than rushing guests to passes.
- **Direct Local Impact**: Porters, lodge owners, yaks, and local transport teams receive fair wages and proper cold-weather equipment on every departure.`,
    highlights: [
      {
        title: "15+ Years on Himalayan Trails",
        subtitle: "Established Outfitter",
        description:
          "Seasoned route leadership across Everest, Annapurna, Manaslu, Langtang, Mustang, and remote restricted valleys.",
      },
      {
        title: "100% Licensed & Insured",
        subtitle: "Govt. Registered",
        description:
          "Registered with the Government of Nepal, Nepal Tourism Board (NTB), TAAN, and NMA.",
      },
      {
        title: "Small-Group & Private Trips",
        subtitle: "Custom Pacing",
        description:
          "Flexible private departures for solo travelers, couples, families, and French- or English-speaking trekking groups.",
      },
      {
        title: "24/7 Kathmandu Support Desk",
        subtitle: "On-Trail Coordination",
        description:
          "Direct operations desk monitoring weather windows, Lukla/Jomsom flight logistics, and pulse-oximeter altitude checks.",
      },
    ],
    isLegalDocs: false,
    showInNav: true,
    isPublished: true,
    sortOrder: 1,
    metaTitle: "About Us | Nepal Society Treks Mountain Outfitters",
    metaDescription:
      "Learn about Nepal Society Treks, our Kathmandu mountain leadership team, local Sherpa guides, and 15+ years organizing safe treks across Nepal.",
  },
  {
    slug: "our-team",
    navLabel: "Our Team",
    eyebrow: "Leadership & Mountain Crew",
    title: "Our Team",
    subtitle:
      "Meet the certified sirdars, alpine guides, high-altitude porters, and Kathmandu trip planners behind every Nepal Society Treks departure.",
    heroImage: "/images/welcomes-to-mountains.jpg",
    content: `## Led by People Who Grew Up in the Himalaya

Behind every smooth crossing of Cho La, Larkya La, or Thorong La is a dedicated local crew who know the mountain weather, valley villages, and teahouse hosts by name.

### Field Safety Standards

- Daily evening pulse-oximeter and acclimatization check-ins above 3,000 meters
- Satellite communication devices and medical first-aid kits carried on remote passes
- Bilingual English and French-speaking lead guides available on request`,
    highlights: [
      {
        title: "Pemba Sherpa",
        subtitle: "Senior Trekking Sirdar · Khumbu",
        description:
          "Over 18 years leading Everest Base Camp, Gokyo Lakes, and Three High Passes crossings with a calm, safety-first approach.",
        imageUrl: "/images/trips/everest.jpg",
      },
      {
        title: "Dawa Tamang",
        subtitle: "Lead Alpine & Langtang Specialist",
        description:
          "Certified NATHM guide specializing in Langtang Valley, Helambu, Gosainkunda, and Manaslu Circuit cultural treks.",
        imageUrl: "/images/trips/langtang.jpg",
      },
      {
        title: "Nima Gurung",
        subtitle: "Annapurna & Upper Mustang Guide",
        description:
          "Deep knowledge of Mustang's rain-shadow trails, Annapurna Sanctuary, and Nar Phu restricted-area itineraries.",
        imageUrl: "/images/trips/annapurna.jpg",
      },
      {
        title: "Kathmandu Operations Desk",
        subtitle: "Permits, Flights & Guest Concierge",
        description:
          "Handles TIMS, National Park & Restricted Area permits, Lukla flights, hotel transfers, and 24/7 traveler assistance.",
        imageUrl: "/images/trips/kathmandu.jpg",
      },
    ],
    isLegalDocs: false,
    showInNav: true,
    isPublished: true,
    sortOrder: 2,
    metaTitle: "Our Team | Certified Himalayan Guides — Nepal Society Treks",
    metaDescription:
      "Meet our licensed Nepali trekking sirdars, high-altitude guides, and Kathmandu operations team dedicated to safe mountain travel.",
  },
  {
    slug: "our-vision",
    navLabel: "Our Vision",
    eyebrow: "Purpose & Philosophy",
    title: "Our Vision & Mission",
    subtitle:
      "Elevating slow, respectful Himalayan mountain travel that safeguards fragile alpine valleys and empowers mountain communities.",
    heroImage: "/images/hero-himalayan-sunrise.jpg",
    content: `## Our Guiding Vision

Mountain travel should leave both the traveler and the host valley stronger than before. We envision a Himalayan trekking culture centered on **unhurried exploration, genuine cultural respect, and measurable local benefit**.

## Core Pillars

1. **Safety Without Shortcuts**: Clear emergency protocols, honest route briefings, and realistic daily elevation gains.
2. **Living Himalayan Heritage**: Partnering with family-owned teahouses, monasteries, and local agricultural suppliers along every trail.
3. **Zero-Trace Mountain Stewardship**: Refillable water practices, pack-in pack-out waste discipline, and support for trail conservation.`,
    highlights: [
      {
        title: "Unhurried Trail Craft",
        subtitle: "Quality Over Volume",
        description:
          "We intentionally limit group sizes so trekkers enjoy quieter trails, authentic conversations, and personal attention.",
      },
      {
        title: "Community Reinvestment",
        subtitle: "Valley Economies",
        description:
          "Keeping trekking revenues within Nepal — directly compensating local guides, porters, and rural mountain lodges.",
      },
      {
        title: "Cross-Cultural Bridge",
        subtitle: "French & Global Hospitality",
        description:
          "Warm communication tailored for international and French-speaking travelers seeking clarity from first inquiry to summit.",
      },
      {
        title: "Long-Term Stewardship",
        subtitle: "Preserving High Trails",
        description:
          "Encouraging reusable flasks, solar lodge use, and low-impact campsites across high-altitude sanctuaries.",
      },
    ],
    isLegalDocs: false,
    showInNav: true,
    isPublished: true,
    sortOrder: 3,
    metaTitle: "Our Vision | Nepal Society Treks",
    metaDescription:
      "Discover Nepal Society Treks's mission and long-term vision for safe, low-impact, community-focused trekking in Nepal, Tibet, and Bhutan.",
  },
  {
    slug: "legal-documents",
    navLabel: "Legal Documents",
    eyebrow: "Official Registration & Compliance",
    title: "Company Details & Official Certificates",
    subtitle:
      "Official Government of Nepal PAN certificate, company registration papers, and licensed trekking accreditations.",
    heroImage: null,
    content: "",
    highlights: [],
    isLegalDocs: true,
    showInNav: true,
    isPublished: true,
    sortOrder: 4,
    metaTitle: "Legal Documents & Certificates | Nepal Society Treks",
    metaDescription:
      "Verify our official Government of Nepal PAN certificate, company registration documents, and licensed trekking affiliations.",
  },
  {
    slug: "why-nepal-society-treks",
    navLabel: "Why Nepal Society Treks",
    eyebrow: "The Nepal Society Treks Difference",
    title: "Why Travel With Nepal Society Treks",
    subtitle:
      "Transparent all-inclusive planning, handpicked mountain lodges, and reliable Kathmandu-to-pass logistics every step of the way.",
    heroImage: "/images/why-us-mountain.jpg",
    content: `## Built Around Clarity, Safety & Warmth

Choosing a mountain outfitter means trusting a team with your health, time, and once-in-a-lifetime Himalayan memories. Here is why guests return to trek with us season after season:

- **Direct Local Pricing — Zero Middleman Markups**: You book directly with our Kathmandu team rather than paying layered overseas agency commissions.
- **Handpicked Teahouses & Meals**: Warm rooms, clean dining halls, and hygienic food preparation vetted personally by our lead sirdars.
- **No Hidden Trail Surprises**: Every permit, national park fee, guide wage, and domestic transfer included in your trip dossier is clearly itemized up front.`,
    highlights: [
      {
        title: "Certified Altitude Safety",
        subtitle: "Medical & Evacuation Readiness",
        description:
          "Pulse-oximeter monitoring, comprehensive first-aid kits, and coordinated helicopter evacuation insurance support.",
      },
      {
        title: "Bilingual Trip Support",
        subtitle: "EN & FR Guidance",
        description:
          "Clear pre-departure dossiers and guided options tailored smoothly for both English and French speakers.",
      },
      {
        title: "Flexible Weather Buffers",
        subtitle: "Proactive Flight Planning",
        description:
          "Thoughtful buffer days for mountain sectors like Lukla and Jomsom plus instant ground/heli coordination if skies shift.",
      },
      {
        title: "Tailor-Made Departures",
        subtitle: "100% Customizable Routes",
        description:
          "Adjust daily walking hours, lodge standards, photography stops, or side valleys around your travel dates.",
      },
    ],
    isLegalDocs: false,
    showInNav: true,
    isPublished: true,
    sortOrder: 5,
    metaTitle: "Why Nepal Society Treks | Trusted Himalayan Outfitters",
    metaDescription:
      "See why trekkers choose Nepal Society Treks for guided treks in Nepal: transparent pricing, licensed guides, safety protocols, and custom routes.",
  },
  {
    slug: "responsible-travel",
    navLabel: "Responsible Travel",
    eyebrow: "Ethics & Sustainability",
    title: "Responsible Travel Policy",
    subtitle:
      "Fair porter welfare, environmental protection, and respectful cultural engagement across every trail we walk.",
    heroImage: "/images/hero-himalayan-meadow.jpg",
    content: `## Protecting the Mountains & People Who Host Us

Trekking in fragile alpine ecosystems carries a shared responsibility. Nepal Society Treks upholds strict welfare and sustainability commitments across all operations:

### Porter Welfare Charter

- **Strict Load Limits**: Every porter carries a maximum of 20 kg total load with balanced weight distribution.
- **Full Alpine Kit**: Windproof jackets, insulated boots, sunglasses, gloves, and warm sleeping gear provided for high passes.
- **Comprehensive Insurance**: Medical, accident, and rescue coverage maintained for all field staff.

### Environmental Practice

- Encouraging water purification drops or SteriPENs instead of single-use plastic bottles along high valleys.
- Packing out non-biodegradable wrappers and batteries back to proper Kathmandu disposal centers.`,
    highlights: [
      {
        title: "Fair Wages & Insurance",
        subtitle: "Staff Welfare First",
        description:
          "Above-award compensation, medical coverage, and protective gear provided to every guide, assistant, and porter.",
      },
      {
        title: "Plastic-Free Hydration",
        subtitle: "Zero Single-Use Bottles",
        description:
          "Promoting boiled lodge water and purification tablets to reduce trail plastic in Khumbu, Annapurna, and Langtang.",
      },
      {
        title: "Cultural Respect",
        subtitle: "Local Traditions",
        description:
          "Briefing guests on monastery etiquette, prayer-wall customs, and modest dress inside rural Himalayan villages.",
      },
      {
        title: "Support Rural Lodges",
        subtitle: "Locally Sourced Meals",
        description:
          "Prioritizing seasonal local produce and authentic teahouse hospitality to strengthen mountain village livelihoods.",
      },
    ],
    isLegalDocs: false,
    showInNav: true,
    isPublished: true,
    sortOrder: 6,
    metaTitle: "Responsible Travel & Porter Welfare | Nepal Society Treks",
    metaDescription:
      "Read Nepal Society Treks's responsible tourism commitments covering porter weight limits, staff insurance, plastic-free trails, and village support.",
  },
  {
    slug: "terms-and-conditions",
    navLabel: "Terms and Conditions",
    eyebrow: "Booking Agreement",
    title: "Terms & Conditions",
    subtitle:
      "Clear booking conditions, cancellation timelines, travel insurance requirements, and itinerary flexibility policies.",
    heroImage: null,
    content: `## 1. Booking & Confirmation

A booking is confirmed once your completed reservation form and the standard trip deposit (typically 20% of the trip total) are received and acknowledged in writing by **Nepal Society Treks**. Remaining balances are settled prior to trek departure or upon arrival in Kathmandu as agreed in your booking invoice.

## 2. Mandatory Travel & Rescue Insurance

All trekkers joining high-altitude routes above 3,000 meters must carry valid personal travel insurance covering medical expenses and **emergency helicopter evacuation** up to the maximum altitude of their chosen itinerary.

## 3. Cancellation & Rescheduling

- **30+ days prior to departure**: Deposit can be credited seamlessly toward a future departure within 18 months, or refunded minus documented permit/flight issuance costs.
- **15–29 days prior to departure**: 25% cancellation fee or free date transfer where airline/hotel rules allow.
- **Under 14 days / No-show**: 50%–100% depending on non-refundable permits and domestic sectors already issued.

## 4. Mountain Weather & Force Majeure

Mountain itineraries in Nepal, Tibet, and Bhutan depend on weather, trail conditions, and domestic flight operations (such as Lukla and Jomsom). Our lead guide reserves the right to adjust daily pacing or routes solely in the interest of guest and crew safety.`,
    highlights: [
      {
        title: "Flexible Date Transfers",
        subtitle: "Advance Notice",
        description:
          "Need to shift travel seasons? We assist with rescheduling unused trek deposits cleanly with advance notice.",
      },
      {
        title: "Safety Authority",
        subtitle: "Guide Discretion",
        description:
          "Decisions regarding acclimatization rests or weather reroutes are made purely for team wellbeing.",
      },
    ],
    isLegalDocs: false,
    showInNav: true,
    isPublished: true,
    sortOrder: 7,
    metaTitle: "Terms & Conditions | Nepal Society Treks",
    metaDescription:
      "Review Nepal Society Treks booking terms, deposit guidelines, cancellation rules, travel insurance requirements, and mountain safety policies.",
  },
  {
    slug: "payment-procedure",
    navLabel: "Payment Procedure & Details",
    eyebrow: "Billing & Transfers",
    title: "Payment Procedure & Details",
    subtitle:
      "Step-by-step guide to paying your trip deposit, bank wire details, card settlement options, and final balance timing.",
    heroImage: null,
    content: `## How Trip Payments Work

We keep payment stages simple and transparent so you always know what has been paid and what covers your permits and reservations.

1. **Step 1 — Reservation Deposit (20%)**: Sent via international bank transfer (SWIFT/Wire) or secure payment link upon itinerary approval to lock permits, guides, and domestic flights.
2. **Step 2 — Written Invoice & Receipt**: Our Kathmandu accounts desk issues an official signed invoice and confirmation voucher within 24 hours of receipt.
3. **Step 3 — Final Balance (80%)**: Due 14 days before arrival via bank transfer, or payable upon arrival in Kathmandu in USD, EUR, NPR, or major credit card (card processor surcharges apply per local Nepalese bank rules).

## Important Notes

- Please ensure international wire fees are covered by the sender so the net invoiced deposit arrives cleanly.
- Always share a copy or screenshot of your bank transfer advice with our booking desk so we can immediately issue restricted-area permits and flight tickets.`,
    highlights: [
      {
        title: "20% Initial Deposit",
        subtitle: "Secures Permits & Crew",
        description:
          "Reserves your trekking dates, guide assignment, hotels in Kathmandu, and domestic mountain flights.",
      },
      {
        title: "Multi-Currency Acceptance",
        subtitle: "USD · EUR · NPR",
        description:
          "Pay via SWIFT international bank wire before travel or settle your remaining balance conveniently upon arrival.",
      },
      {
        title: "Official Tax Invoices",
        subtitle: "Registered Nepalese Company",
        description:
          "All payments are receipted officially under our Government of Nepal PAN-registered entity.",
      },
      {
        title: "Direct Support Desk",
        subtitle: "No Hidden Gateway Surprises",
        description:
          "Reach our Kathmandu billing desk directly via WhatsApp or email before initiating any transfer.",
      },
    ],
    isLegalDocs: false,
    showInNav: true,
    isPublished: true,
    sortOrder: 8,
    metaTitle: "Payment Procedure & Details | Nepal Society Treks",
    metaDescription:
      "Learn how to complete your Nepal Society Treks booking deposit, international bank wire transfer, or Kathmandu balance payment safely.",
  },
  {
    slug: "privacy-policy",
    navLabel: "Privacy Policy",
    eyebrow: "Data Protection",
    title: "Privacy Policy",
    subtitle:
      "How Nepal Society Treks collects, uses, and safeguards your passport details, trekking permits data, and contact information.",
    heroImage: null,
    content: `## Respecting Your Personal Information

When you request a custom itinerary or book a trek with **Nepal Society Treks**, we collect only the details genuinely needed to prepare your journey, apply for official Himalayan trekking permits, and keep you safe on the trail.

### Information We Collect

- Contact information (name, email, phone/WhatsApp) shared via booking or inquiry forms
- Passport copies and emergency contact details required by the Department of Immigration, Nepal Tourism Board (TIMS), National Parks, and airlines
- Dietary notes or medical/altitude disclosures voluntarily provided for safe trip planning

### How We Safeguard Your Data

- We never sell, rent, or trade traveler data to third-party marketers.
- Documents collected for permits and domestic flights are shared strictly with authorized Nepalese government offices and airline partners.
- You may request access to, correction of, or deletion of your personal contact records at any time by emailing our Kathmandu office.`,
    highlights: [
      {
        title: "Strict Permit-Only Sharing",
        subtitle: "Zero Data Brokerage",
        description:
          "Passport data is used solely for TIMS, National Park permits, restricted-area visas, and domestic airlines.",
      },
      {
        title: "Full User Control",
        subtitle: "Access & Deletion",
        description:
          "Contact our office anytime to update, export, or erase personal traveler records after your trip.",
      },
    ],
    isLegalDocs: false,
    showInNav: true,
    isPublished: true,
    sortOrder: 9,
    metaTitle: "Privacy Policy | Nepal Society Treks",
    metaDescription:
      "Read Nepal Society Treks's privacy policy on how traveler contact info and passport documents are securely used for trekking permits.",
  },
];

export function parseCompanyHighlights(raw: unknown): CompanyPageHighlightDTO[] {
  if (!Array.isArray(raw)) return [];
  const out: CompanyPageHighlightDTO[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const title = typeof obj.title === "string" ? obj.title.trim() : "";
    const description =
      typeof obj.description === "string" ? obj.description.trim() : "";
    if (!title && !description) continue;
    const subtitle =
      typeof obj.subtitle === "string" && obj.subtitle.trim()
        ? obj.subtitle.trim()
        : undefined;
    const imageUrl =
      typeof obj.imageUrl === "string" && obj.imageUrl.trim()
        ? obj.imageUrl.trim()
        : undefined;
    out.push({ title, subtitle, description, imageUrl });
  }
  return out;
}

export async function ensureDefaultCompanyPages(): Promise<void> {
  const existing = await prisma.companyPage.findMany({
    select: { slug: true },
  });
  const existingSlugs = new Set(existing.map((r) => r.slug));
  const missing = DEFAULT_COMPANY_PAGES.filter(
    (item) => !existingSlugs.has(item.slug)
  );
  if (missing.length === 0) return;

  for (const item of missing) {
    await prisma.companyPage.upsert({
      where: { slug: item.slug },
      update: {},
      create: {
        slug: item.slug,
        navLabel: item.navLabel,
        eyebrow: item.eyebrow,
        title: item.title,
        subtitle: item.subtitle,
        content: item.content,
        heroImage: item.heroImage,
        highlights: item.highlights as unknown as object,
        isLegalDocs: item.isLegalDocs,
        showInNav: item.showInNav,
        isPublished: item.isPublished,
        sortOrder: item.sortOrder,
        metaTitle: item.metaTitle,
        metaDescription: item.metaDescription,
      },
    });
  }
}
