export type BotToneId =
  | "editorial"
  | "alpine"
  | "cultural"
  | "luxury"
  | "concise"
  | "custom";

export interface BotTonePreset {
  id: BotToneId;
  label: string;
  description: string;
  instruction: string;
}

export const BOT_TONE_PRESETS: BotTonePreset[] = [
  {
    id: "editorial",
    label: "Balanced Editorial (Default)",
    description: "Clear, authoritative Himalayan travel writing for general trekkers.",
    instruction:
      "Write in a clear, grounded, trustworthy Himalayan travel-editorial voice. Be specific and natural without hype.",
  },
  {
    id: "alpine",
    label: "Alpine & Expedition",
    description: "Technical, safety-focused tone suited for peak climbing and high passes.",
    instruction:
      "Write in an experienced mountaineering and alpine operations voice emphasizing acclimatization, safety logistics, and route precision.",
  },
  {
    id: "cultural",
    label: "Cultural & Storytelling",
    description: "Warm, heritage-rich tone for homestays, valleys, and monastery trails.",
    instruction:
      "Write in a warm, respectful storytelling tone highlighting local ethnic traditions, monasteries, architecture, and village hospitality.",
  },
  {
    id: "luxury",
    label: "Luxury & Boutique",
    description: "Refined concierge tone for helicopter tours and comfort-focused itineraries.",
    instruction:
      "Write in a polished boutique-concierge voice emphasizing comfort, personalized service, and seamless logistics.",
  },
  {
    id: "concise",
    label: "Crisp & Direct",
    description: "Short, scannable summaries with minimal prose.",
    instruction:
      "Keep all summaries crisp, scannable, and practical with short paragraphs and direct bullet points.",
  },
  {
    id: "custom",
    label: "Custom Client Tone",
    description: "Specify your own brand voice instructions.",
    instruction: "",
  },
];
