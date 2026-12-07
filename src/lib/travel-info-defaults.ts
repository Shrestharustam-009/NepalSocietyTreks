import prisma from "@/lib/prisma";
import type { TravelInfoHighlightDTO } from "@/lib/types";

export interface DefaultTravelInfoSeed {
  slug: string;
  navLabel: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  content: string;
  heroImage: string | null;
  highlights: TravelInfoHighlightDTO[];
  showInNav: boolean;
  isPublished: boolean;
  sortOrder: number;
  metaTitle: string;
  metaDescription: string;
}

export const DEFAULT_TRAVEL_INFO_PAGES: DefaultTravelInfoSeed[] = [
  {
    slug: "altitude-sickness",
    navLabel: "Altitude Sickness",
    eyebrow: "Travel Info",
    title: "Altitude Sickness",
    subtitle:
      "Understanding Acute Mountain Sickness (AMS), safe acclimatization rhythms, hydration, and high-altitude safety protocols on Himalayan trails.",
    heroImage: "/images/trips/hero-ama-dablam.jpg",
    content: `## Recognizing Acute Mountain Sickness (AMS)

Trekking across the Nepal Himalaya — from Everest Base Camp and Gokyo Lakes to Annapurna, Langtang, and Manaslu — takes you above 3,000 meters where reduced air pressure lowers oxygen availability. While mild breathlessness on steep ascents is normal, **Acute Mountain Sickness (AMS)** occurs when your body needs more time to adapt.

## Early Warning Symptoms to Watch For

- **Persistent headache** that does not resolve with hydration and rest
- **Loss of appetite, nausea, or light dizziness** during evening arrivals at camp
- **Disrupted sleep or unusual fatigue** out of proportion to the day's walk

## How Nepal Society Treks Keeps You Safe

1. **Gradual Elevation Gain**: Above 3,000 meters, we follow conservative sleeping elevation steps with dedicated acclimatization days at Namche Bazaar, Dingboche, Samagaon, or Manang.
2. **Daily Health Monitoring**: Lead guides carry pulse oximeters for evening checks and inspect every trekker's comfort level before ascending further.
3. **Hydration & Nutrition**: Aim for 3 to 4 liters of water, herbal tea, or warm soup daily while avoiding alcohol during active ascents.
4. **Golden Rule of Descent**: If moderate symptoms persist or worsen, descending 300 to 500 meters with a dedicated guide is immediate, effective, and non-negotiable.`,
    highlights: [
      {
        title: "Climb High, Sleep Low",
        subtitle: "Acclimatization Principle",
        description:
          "Active rest-day hikes to nearby ridges prepare red blood cells for higher camps without overburdening sleep recovery.",
      },
      {
        title: "Evening Oximeter Checks",
        subtitle: "Guide Safety Protocol",
        description:
          "Our sirdars track oxygen saturation and resting pulse trends nightly above 3,200 meters.",
      },
    ],
    showInNav: true,
    isPublished: true,
    sortOrder: 1,
    metaTitle: "Altitude Sickness Guide | Himalayan Safety — Nepal Society Treks",
    metaDescription:
      "Learn how to prevent, recognize, and safely manage Acute Mountain Sickness (AMS) during high-altitude treks in Nepal.",
  },
  {
    slug: "best-season",
    navLabel: "Best Season",
    eyebrow: "Travel Info",
    title: "Best Season for Nepal Trekking",
    subtitle:
      "Month-by-month Himalayan weather windows across autumn, spring, winter, and monsoon valleys.",
    heroImage: "/images/hero-himalayan-sunrise.jpg",
    content: `## Two Premier Trekking Windows

Nepal offers year-round trekking depending on altitude and valley microclimates, though two main seasons stand out for crisp mountain visibility and stable trail conditions.

### Autumn (Mid-September to November)

- **Clear post-monsoon skies** offering razor-sharp sunrise panoramas of Everest, Annapurna, Manaslu, and Dhaulagiri
- Comfortable daytime walking temperatures and crisp starry nights
- Lively Dashain and Tihar cultural festivals across mountain villages

### Spring (March to May)

- **Blooming rhododendron forests** turning lower hillsides crimson, pink, and white
- Warmer daytime conditions suited to high passes like Thorong La, Larkya La, and Kongma La
- Longer daylight hours ideal for photographers and peak expeditions

### Winter & Rain-Shadow Summers

From **December to February**, lower-elevation routes such as Poon Hill, Langtang, and Mardi Himal remain quiet and brilliant under blue winter skies. During **June to August**, trans-Himalayan rain-shadow valleys including **Upper Mustang** and **Nar Phu** stay remarkably dry behind the main crest.`,
    highlights: [
      {
        title: "Autumn Peak Window",
        subtitle: "Sept – Nov",
        description:
          "Dry air, stable domestic mountain flights, and unobstructed 8,000-meter skyline views.",
      },
      {
        title: "Spring Floral Trails",
        subtitle: "Mar – May",
        description:
          "Mild temperatures, vibrant alpine blossoms, and prime high-pass snow stability.",
      },
    ],
    showInNav: true,
    isPublished: true,
    sortOrder: 2,
    metaTitle: "Best Season to Trek in Nepal | Nepal Society Treks",
    metaDescription:
      "Compare autumn, spring, winter, and rain-shadow summer trekking seasons across Everest, Annapurna, Langtang, and Upper Mustang.",
  },
  {
    slug: "equipment-list",
    navLabel: "Equipment List",
    eyebrow: "Travel Info",
    title: "Trekking Equipment List",
    subtitle:
      "Practical layering, footwear, sleeping gear, and personal trail essentials curated by our Kathmandu guides.",
    heroImage: "/images/home-camp.jpg",
    content: `## Packing Light & Layering Smart

Temperature swings in the Himalaya can span 25°C between sunny midday valley trails and windy high passes before dawn. Effective layering keeps your daypack light while your main duffel (carried between camps by our porters) holds evening warmth.

### Footwear & Lower Body

- Well-broken-in waterproof trekking boots with firm ankle support
- 3 to 4 pairs of merino wool or synthetic cushioning hiking socks
- Lightweight quick-dry trekking trousers plus insulated fleece pants for lodges

### Upper Body Layering System

- Moisture-wicking merino or synthetic base layers (avoid cotton on the trail)
- Warm mid-layer fleece or lightweight insulated pullover
- Windproof & waterproof breathable hardshell jacket
- Packable down jacket rated for sub-zero lodge evenings (-10°C to -15°C)

### Trail Essentials & Documents

- **Daypack (25–35L)** with rain cover, UV400 glacier sunglasses, sun hat, and thermal beanie
- Reusable 1L water bottles or hydration flask plus water purification tablets
- Personal first-aid pouch, sunscreen (SPF 50+), lip balm, headlamp with spare batteries, and trekking poles`,
    highlights: [
      {
        title: "Sleeping Bag & Duffel Included",
        subtitle: "Kathmandu Gear Support",
        description:
          "We supply clean four-season sleeping bags and waterproof expedition duffels upon request before departure.",
      },
      {
        title: "Rent or Buy in Thamel",
        subtitle: "Local Outfitting",
        description:
          "Forgot micro-spikes or trekking poles? Our guides help you pick reliable gear locally before trailhead departure.",
      },
    ],
    showInNav: true,
    isPublished: true,
    sortOrder: 3,
    metaTitle: "Himalayan Trekking Equipment List | Nepal Society Treks",
    metaDescription:
      "Complete packing checklist for Nepal trekking: broken-in boots, down jacket, layering basics, daypack gear, and first-aid items.",
  },
  {
    slug: "is-nepal-safe",
    navLabel: "Is Nepal Safe?",
    eyebrow: "Travel Info",
    title: "Is Nepal Safe for Trekking?",
    subtitle:
      "What travelers experience on Nepal's welcoming mountain trails, plus practical health, insurance, and solo-travel guidance.",
    heroImage: "/images/about-himalayan-trail.jpg",
    content: `## Warm Hospitality Across Mountain Valleys

Nepal has long been celebrated as one of Asia's most welcoming destinations for international and solo travelers alike. Outside extreme altitude weather conditions, personal safety crime along established teahouse trails is remarkably low, and rural communities extend genuine warmth under the traditional spirit of *Atithi Devo Bhava* ("the guest is welcome as a friend").

## Practical Safety Pillars

- **Licensed Guide Accompaniment**: Walking with a certified English- or French-speaking guide eliminates navigation confusion in sudden cloud cover and keeps pace aligned with safe altitude guidelines.
- **Food & Water Hygiene**: Stick to freshly cooked lodge meals (*dal bhat*, hot soups, boiled noodles) and purified or boiled drinking water rather than untreated stream water.
- **Comprehensive Travel Insurance**: Make sure your policy covers high-altitude trekking up to your route's maximum pass (e.g., 5,500m or 6,000m) and emergency helicopter evacuation.`,
    highlights: [
      {
        title: "Verified Teahouse Network",
        subtitle: "Trusted Lodges",
        description:
          "We book family-run teahouses known for clean kitchens, dry rooms, and reliable local hosts.",
      },
      {
        title: "24/7 Operations Contact",
        subtitle: "Kathmandu Desk",
        description:
          "Constant radio/WhatsApp coordination between mountain guides and our Thamel dispatch team.",
      },
    ],
    showInNav: true,
    isPublished: true,
    sortOrder: 4,
    metaTitle: "Is Nepal Safe for Trekking? | Nepal Society Treks",
    metaDescription:
      "Honest travel safety guide for Nepal trekking: trail hospitality, guide support, clean food & water habits, and altitude insurance.",
  },
  {
    slug: "trip-difficulty-grade",
    navLabel: "Trip Difficulty Grade",
    eyebrow: "Travel Info",
    title: "Trip Difficulty Grades",
    subtitle:
      "Clear pacing benchmarks — Easy, Moderate, Challenging, and Strenuous — to help you pick the right trail for your fitness level.",
    heroImage: "/images/trips/everest.jpg",
    content: `## How We Grade Every Itinerary

Our trip grades reflect daily walking hours, cumulative elevation gain, pass crossings, and lodge simplicity so there are zero surprises on the trail.

### Grade 1 — Easy / Scenic Foothills
- **3 to 5 hours** daily walking below 3,300 meters on well-graded stone steps and village paths
- Ideal for first-time Himalayan walkers, families, and short escapes such as Poon Hill or Nagarkot-Chisapani

### Grade 2 — Moderate
- **4 to 6 hours** daily walking up to ~4,200 meters with gradual ups and downs
- Suited for active travelers who enjoy weekend hikes; examples include Langtang Valley and Annapurna Base Camp

### Grade 3 — Challenging
- **5 to 7 hours** daily reaching 4,900 to 5,550 meters on moraine trails and thinner air
- Requires consistent cardio preparation prior to departure (Everest Base Camp, Gokyo Lakes, Manaslu Circuit)

### Grade 4 — Strenuous / High Passes
- **6 to 9 hours** on remote alpine terrain above 5,000 meters involving multiple passes (Everest Three Passes, Upper Dolpo)`,
    highlights: [
      {
        title: "Custom Pacing Available",
        subtitle: "Private Departures",
        description:
          "Any standard itinerary can include an extra acclimatization or rest day tailored to your comfort.",
      },
      {
        title: "8 Weeks Prep Guide",
        subtitle: "Cardio & Stairs",
        description:
          "Consistent brisk incline walks, stair climbs, and weekend day-hikes prepare your legs for mountain steps.",
      },
    ],
    showInNav: true,
    isPublished: true,
    sortOrder: 5,
    metaTitle: "Trekking Difficulty Grades Explained | Nepal Society Treks",
    metaDescription:
      "Understand Easy, Moderate, Challenging, and Strenuous Himalayan trek grades by daily hours, elevation, and trail terrain.",
  },
  {
    slug: "visa-information",
    navLabel: "Visa Information",
    eyebrow: "Travel Info",
    title: "Nepal Visa & Permit Information",
    subtitle:
      "Simple On-Arrival tourist visa fees at Tribhuvan International Airport, required photos, and restricted-area permits.",
    heroImage: "/images/trips/kathmandu.jpg",
    content: `## Nepal Tourist Visa On Arrival

For most European, North American, Australian, and international travelers, obtaining a **Nepal Tourist Visa** on arrival at Kathmandu's Tribhuvan International Airport (TIA) is fast and straightforward. Complete your online pre-arrival form within 15 days of flying at Nepal Immigration, keep a printed or digital barcode, and pay at the airport counter.

### Standard Tourist Visa Fees

- **15 Days**: USD 30
- **30 Days**: USD 50 (recommended for most 12–16 day treks including buffer days)
- **90 Days**: USD 125

*Visa fees are payable in crisp USD cash or major convertible currencies (card machines can occasionally be offline, so carrying exact USD bills speeds up arrival).*

### Passport & Permit Checklist

1. **Passport Validity**: At least **6 months remaining** past your planned departure date from Nepal, plus two blank visa pages.
2. **Passport Photos**: Carry 4 printed passport-size photos for National Park, TIMS, and Restricted Area Permits (our Kathmandu team handles all trekking permit paperwork on arrival).
3. **Restricted Regions**: Special permits for Manaslu, Upper Mustang, Nar Phu, and Kanchenjunga require minimum two trekkers and an authorized local agency like Nepal Society Treks.`,
    highlights: [
      {
        title: "Permits Handled for You",
        subtitle: "Zero Bureaucracy",
        description:
          "We arrange TIMS, Sagarmatha, ACAP, Langtang, and Restricted Area permits before you reach the trailhead.",
      },
      {
        title: "Keep 30-Day Buffer",
        subtitle: "Recommended Visa",
        description:
          "Choose the 30-day USD 50 visa for 2-week treks to allow relaxed buffer days around mountain weather.",
      },
    ],
    showInNav: true,
    isPublished: true,
    sortOrder: 6,
    metaTitle: "Nepal Visa & Trekking Permits | Nepal Society Treks",
    metaDescription:
      "Nepal On-Arrival Tourist Visa fees, passport validity requirements, photos, and Himalayan trekking permit guidance.",
  },
];

export function parseTravelInfoHighlights(raw: unknown): TravelInfoHighlightDTO[] {
  if (!Array.isArray(raw)) return [];
  const out: TravelInfoHighlightDTO[] = [];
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

/** Seeds the default Travel Info sub-headers once when the table is completely empty. */
export async function ensureDefaultTravelInfoPages(): Promise<void> {
  const existingCount = await prisma.travelInfoPage.count();
  if (existingCount > 0) return;

  for (const item of DEFAULT_TRAVEL_INFO_PAGES) {
    await prisma.travelInfoPage.create({
      data: {
        slug: item.slug,
        navLabel: item.navLabel,
        eyebrow: item.eyebrow,
        title: item.title,
        subtitle: item.subtitle,
        content: item.content,
        heroImage: item.heroImage,
        highlights: item.highlights as unknown as object,
        showInNav: item.showInNav,
        isPublished: item.isPublished,
        sortOrder: item.sortOrder,
        metaTitle: item.metaTitle,
        metaDescription: item.metaDescription,
      },
    });
  }
}
