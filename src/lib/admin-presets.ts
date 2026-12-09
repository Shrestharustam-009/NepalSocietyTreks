import type { TripServiceGroupDTO } from "./types";

export const HERO_IMAGE_PRESETS: { label: string; url: string }[] = [
  {
    label: "Himalayan Golden Peak Sunrise",
    url: "/images/hero-himalayan-sunrise.jpg",
  },
  {
    label: "Himalayan Meadow & Prayer Flags",
    url: "/images/hero-himalayan-meadow.jpg",
  },
  { label: "Everest Panorama", url: "/images/trips/everest.jpg" },
  { label: "Ama Dablam Alpine", url: "/images/trips/hero-ama-dablam.jpg" },
  { label: "Annapurna Sanctuary", url: "/images/trips/annapurna.jpg" },
  { label: "Langtang Valley", url: "/images/trips/langtang.jpg" },
  { label: "Manaslu Circuit", url: "/images/trips/manaslu.jpg" },
  { label: "Upper Mustang", url: "/images/trips/mustang.jpg" },
  { label: "Gokyo Lakes", url: "/images/trips/gokyo.jpg" },
  { label: "Kanchenjunga Wilderness", url: "/images/trips/kanchenjunga.jpg" },
  { label: "Tibet Roof of World", url: "/images/trips/tibet.jpg" },
  { label: "Bhutan Tiger's Nest", url: "/images/trips/bhutan.jpg" },
  { label: "Peak Climbing Ice Ridge", url: "/images/trips/peak.jpg" },
  { label: "Helicopter Tour Flight", url: "/images/trips/helicopter.jpg" },
  { label: "Chitwan Wildlife Safari", url: "/images/trips/safari.jpg" },
  { label: "Kathmandu Heritage", url: "/images/trips/kathmandu.jpg" },
  { label: "Himalayan Foothills", url: "/images/trips/foothills.jpg" },
  { label: "Gosainkunda Alpine Lakes", url: "/images/trips/gosainkunda.jpg" },
];

export const HERO_VIDEO_PRESETS: { label: string; url: string }[] = [
  {
    label: "Himalayan Aerial Flight (4K)",
    url: "/videos/himalaya-flight.mp4",
  },
];

export const DEFAULT_INCLUDES_TEMPLATE: string[] = [
  "Airport transfers in Kathmandu by private vehicle upon arrival and departure",
  "3 nights star-rated hotel accommodation in Kathmandu with breakfast",
  "Licensed, English-speaking government-certified Sherpa trek leader",
  "Porters to carry main duffel baggage (1 porter for every 2 trekkers, max 12 kg each)",
  "All required trekking permits, TIMS card, and National Park / Conservation entry fees",
  "Full-board teahouse accommodation and 3 hot meals daily (Breakfast, Lunch, Dinner) on the trail",
  "Comprehensive wilderness first-aid medical kit & pulse oximeter carried by guide",
  "Warm sleeping bag and down jacket provided on loan for the trek",
  "All government taxes, VAT, and official logistics documentation",
];

export const DEFAULT_EXCLUDES_TEMPLATE: string[] = [
  "International airfare to and from Tribhuvan International Airport, Kathmandu",
  "Nepal entry visa fees (issued on arrival at Kathmandu airport)",
  "Comprehensive travel & high-altitude helicopter evacuation insurance (mandatory)",
  "Lunch and dinner while staying in Kathmandu",
  "Personal trail expenses: hot showers, battery charging, Wi-Fi, bottled water & snacks",
  "Alcoholic beverages, soft drinks, and espresso-bar drinks along the trail",
  "Extra hotel nights in Kathmandu due to early arrival, late departure, or flight delays",
  "Tips and gratuities for guides, assistant guides, and porters",
];

export const DEFAULT_GEAR_TEMPLATE: string[] = [
  "Moisture-wicking thermal base layers (2–3 tops & bottoms).",
  "Fleece jacket or warm breathable mid-layer.",
  "Insulated down jacket rated for sub-zero mountain evenings.",
  "Waterproof and windproof outer shell jacket and rain trousers.",
  "Comfortable quick-dry trekking trousers and hiking shirts.",
  "Warm wool beanie, sun hat, and breathable neck gaiter / buff.",
  "Lightweight liner gloves and insulated waterproof mountain gloves.",
  "4–5 pairs of cushioned merino wool trekking socks.",
  "Broken-in, waterproof high-ankle trekking boots.",
  "Comfortable camp shoes or sandals for teahouses.",
  "30–40 litre comfortable daypack with waterproof rain cover.",
  "Sturdy 70–80L duffel bag for porter-carried luggage.",
  "Adjustable trekking poles for steep ascents and knee protection.",
  "LED headlamp with spare batteries and 20,000 mAh power bank.",
  "Two 1-litre reusable insulated water bottles & water purifier tablets/filter.",
  "UV400 sunglasses, SPF 50+ sunscreen, lip balm, blister plasters & personal first-aid.",
];

export const DEFAULT_FAQS_TEMPLATE: { question: string; answer: string }[] = [
  {
    question: "How physically fit do I need to be for this trek?",
    answer:
      "You should be comfortable walking 5 to 7 hours per day on uneven stone staircases and mountain trails carrying a light daypack (5–6 kg). Building cardio stamina with brisk hikes, stair climbing, or jogging 6–8 weeks prior is ideal.",
  },
  {
    question: "What is the best time of year to do this trek?",
    answer:
      "Spring (March to May) and Autumn (mid-September to November) provide the clearest mountain visibility, mild daytime walking weather, and stable trail logistics. Winter offers crisp skies and quiet trails for well-equipped trekkers.",
  },
  {
    question: "How do you manage altitude acclimatization and safety?",
    answer:
      "Our itineraries follow gradual ascent profiles with dedicated rest and acclimatization hikes. Guides carry calibrated pulse oximeters to monitor oxygen saturation twice daily, first-aid supplies, and coordinate immediate satellite evacuation if needed.",
  },
  {
    question: "What kind of accommodation and food are provided on the trail?",
    answer:
      "Along the trail you stay in the best available locally run mountain teahouses (twin-share heated dining hall rooms, attached baths at lower elevations). Freshly cooked hot meals include Dal Bhat, noodles, soups, pasta, pancakes, and warm drinks.",
  },
  {
    question: "What permits and travel insurance are required?",
    answer:
      "Nepal Society Treks arranges all mandatory national park, conservation area, and local trekking permits in advance. Every traveller must hold comprehensive travel insurance covering high-altitude medical care and emergency helicopter evacuation.",
  },
  {
    question: "What happens if domestic mountain flights are delayed by weather?",
    answer:
      "Mountain weather around airstrips like Lukla or Jomsom can cause delays. We always recommend keeping 1–2 buffer days at the end of your international flight schedule, and our Thamel operations desk prioritizes rebooking or optional helicopter transfers.",
  },
];

export const DEFAULT_INCLUDE_GROUPS_TEMPLATE: TripServiceGroupDTO[] = [
  {
    id: "inc-accommodation",
    title: "Accommodations",
    icon: "accommodation",
    subtitle: "Hotel stays in Kathmandu & twin-share mountain teahouses",
    items: [
      "Hotel accommodation in Kathmandu with buffet breakfast as per itinerary",
      "Free Wi-Fi in Kathmandu hotel",
      "Best available mountain teahouse / lodge accommodation along the trail",
    ],
  },
  {
    id: "inc-meals",
    title: "Meals During the Trek",
    icon: "meals",
    subtitle: "Freshly prepared hot meals chosen daily from the teahouse menu",
    items: [
      "Daily Breakfast, Lunch & Dinner during the trek with hot tea/coffee",
      "Welcome dinner in Kathmandu with our expedition team",
    ],
  },
  {
    id: "inc-transport",
    title: "Ground Transportation & Domestic Flights",
    icon: "transport",
    subtitle: null,
    items: [
      "International airport pick-up and drop-off by private vehicle",
      "Private vehicle / domestic flight transfers to and from trek start point",
      "All domestic airport taxes and passenger handling",
    ],
  },
  {
    id: "inc-guide",
    title: "Trekking Guide & Porters",
    icon: "guide",
    subtitle: null,
    items: [
      "Licensed, government-certified English-speaking Sherpa trek leader",
      "Strong porters to carry main duffel baggage (1 porter per 2 trekkers)",
      "Guide and porter salaries, meals, lodging, transport, and insurance covered",
    ],
  },
  {
    id: "inc-equipment",
    title: "Equipment for the Trek",
    icon: "equipment",
    subtitle: null,
    items: [
      "Complimentary water-resistant trekking duffel bag",
      "Warm down jacket and sleeping bag provided on loan for the trek",
      "Route map and Nepal Society Treks souvenir",
    ],
  },
  {
    id: "inc-permits",
    title: "Permits & Company Support",
    icon: "support",
    subtitle: null,
    items: [
      "All required trekking permits, TIMS card, and National Park / Conservation entry fees",
      "24/7 emergency coordination, pre-trip briefing, and medical first-aid kit with pulse oximeter",
    ],
  },
];

export const DEFAULT_EXCLUDE_GROUPS_TEMPLATE: TripServiceGroupDTO[] = [
  {
    id: "exc-drinks",
    title: "Drinks & Trail Extras",
    icon: "meals",
    subtitle: null,
    items: [
      "Hard and soft drinks, espresso coffee, and bottled beverages",
      "Hot showers, battery charging, and Wi-Fi at higher mountain teahouses",
    ],
  },
  {
    id: "exc-ktm",
    title: "Accommodation & Meals in Kathmandu",
    icon: "accommodation",
    subtitle: null,
    items: [
      "Lunch and dinner while staying in Kathmandu",
      "Extra hotel nights caused by early return, late departure, or flight weather delays",
    ],
  },
  {
    id: "exc-travel",
    title: "International Travel & Insurance",
    icon: "permits",
    subtitle: null,
    items: [
      "International airfare to and from Kathmandu",
      "Nepal entry visa fees (issued on arrival)",
      "Travel and high-altitude emergency helicopter evacuation insurance (mandatory)",
    ],
  },
  {
    id: "exc-personal",
    title: "Personal Expenses & Gratuities",
    icon: "support",
    subtitle: null,
    items: [
      "Personal trekking gear, snacks, and souvenirs",
      "Tips and gratuities for guides, assistant guides, and porters",
    ],
  },
];

export const KNOW_BEFORE_YOU_GO_PRESETS: {
  label: string;
  title: string;
  content: string;
}[] = [
  {
    label: "Physical Fitness",
    title: "Physical Fitness and Trekking Preparation",
    content:
      "This Himalayan itinerary rewards steady aerobic stamina because of consecutive walking days, stone-stepped climbs, and thinning mountain air.\n\n## Recommended Preparation\n\nBegin preparing at least **8–12 weeks before departure**:\n\n- Walk or hike regularly, gradually increasing distance and elevation gain\n- Practise uphill and downhill walking on stairs or hilly trails\n- Include cardiovascular exercises such as cycling, swimming, or jogging 3–4 times per week\n- Strengthen your legs, core, and back for multi-day pack stability\n- Wear and break in your trekking boots well before arriving in Nepal",
  },
  {
    label: "Best Time to Trek",
    title: "Best Time to Trek & Seasonal Weather",
    content:
      "Spring (March–May) and autumn (mid-September–November) offer the clearest mountain panoramas and most comfortable daytime trail conditions.\n\n## Spring (March to May)\n\nWarming valley temperatures bring bright morning skies, blooming rhododendron forests along lower ridges, and reliable pass weather.\n\n## Autumn (September to November)\n\nPost-monsoon air leaves Himalayan horizons razor sharp with mild days, crisp starry nights, and vibrant mountain festivals.\n\n## Winter & Monsoon\n\nDecember–February offers quiet trails and crisp sunshine with cold sub-zero nights above 3,500m, while June–August brings afternoon showers in lower valleys.",
  },
  {
    label: "Accommodation",
    title: "Accommodation and Mountain Teahouses",
    content:
      "Throughout the trek you stay in locally run Himalayan teahouses offering warm Sherpa, Gurung, or Tamang hospitality and twin-share bedrooms.\n\n## What to Expect at Lodges\n\n- Clean twin rooms with mattresses, pillows, and warm blankets (supplemented by your four-season sleeping bag at higher camps)\n- Cozy wood- or stove-heated communal dining halls where trekkers gather every evening\n- Attached bathrooms at lower elevations and shared facilities higher up the valley\n- Solar charging, hot showers, and Wi-Fi available for a modest local fee",
  },
  {
    label: "Food & Water",
    title: "Food, Meals & Drinking Water",
    content:
      "Freshly cooked, high-energy meals are served daily from the teahouse menu to keep you fuelled on the trail.\n\n## Meals Along the Route\n\n- Hearty breakfasts: Tibetan bread, porridge, pancakes, eggs, muesli, and hot tea or coffee\n- Trail favourites: **Dal Bhat** (bottomless lentil soup, rice & seasonal curry), Sherpa stew, garlic soup, momos, noodle stir-fries, and pasta\n- Vegetarian, vegan, and dietary preferences are happily accommodated\n\n## Safe Drinking Water\n\nDrink **3 to 4 litres daily** at altitude. Carry two 1-litre reusable insulated bottles — boiled drinking water is available at every lodge, or purify tap/spring water using filter bottles, UV purifiers, or chlorine dioxide drops.",
  },
  {
    label: "Flights & Logistics",
    title: "Flights, Transport & Baggage Delays",
    content:
      "Mountain transport and domestic STOL flights in Nepal operate under visual flight rules and depend strictly on clear weather.\n\n## Luggage & Porter Allowance\n\n- Domestic mountain flights generally allow **10 kg checked duffel + 5 kg daypack** (15 kg total per passenger)\n- Porters carry your main duffel bag between lodges so you walk comfortably with only your light daypack\n- Excess city luggage can be stored safely free of charge at our Kathmandu hotel\n\n## Recommended Buffer Days\n\nAlways build **1–2 buffer days** in Kathmandu before your international return flight in case mountain weather delays domestic transfers.",
  },
  {
    label: "Permits & Insurance",
    title: "Permits, Documents & Travel Insurance",
    content:
      "All mandatory national park, conservation area, and local rural municipality trekking permits are arranged in advance by **Nepal Society Treks**.\n\n## Required Documents\n\n- Original passport with at least **6 months remaining validity** and a Nepal entry visa\n- 2 recent passport-sized photographs (digital or print)\n- Travel insurance certificate covering **medical treatment and emergency helicopter evacuation** up to your trek's maximum elevation",
  },
  {
    label: "Altitude & Safety",
    title: "Altitude Sickness and Acclimatization",
    content:
      "Respecting gradual elevation gain is the key to a safe, enjoyable Himalayan journey.\n\n## Our Acclimatization Protocol\n\n- Carefully paced daily altitude gains with scheduled rest days and **\"climb high, sleep low\"** ridge hikes\n- Twice-daily oxygen saturation checks using calibrated pulse oximeters carried by your guide\n- Unhurried walking rhythm with generous hydration and garlic-soup stops\n\nCommunicate immediately with your guide if you feel a persistent headache, nausea, dizziness, or unusual fatigue.",
  },
  {
    label: "Guides & Emergency Support",
    title: "Safety, Guides & Emergency Support",
    content:
      "Every departure is led by a licensed, government-certified Nepali mountain guide trained in wilderness first aid and high-altitude response.\n\n## On-Trail Safety Backing\n\n- Comprehensive first-aid medical kit and pulse oximeter carried on every trek\n- Direct 24/7 communication with our Thamel operations desk in Kathmandu\n- Immediate coordination with helicopter rescue services and partner clinics if an emergency ever arises",
  },
];

export function slugifyClient(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}
