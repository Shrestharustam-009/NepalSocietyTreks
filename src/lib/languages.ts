export const SITE_LANGUAGE_CODES = ["en", "fr", "ne", "zh-CN"] as const;

export type SiteLanguageCode = (typeof SITE_LANGUAGE_CODES)[number];

export interface SiteLanguageOption {
  code: SiteLanguageCode;
  short: string;
  label: string;
  adminLabel: string;
  fullLabel: string;
}

export const SITE_LANGUAGES: readonly SiteLanguageOption[] = [
  {
    code: "en",
    short: "EN",
    label: "English",
    adminLabel: "English (EN)",
    fullLabel: "English (EN)",
  },
  {
    code: "fr",
    short: "FR",
    label: "Français",
    adminLabel: "Français (FR)",
    fullLabel: "Français / French (FR)",
  },
  {
    code: "ne",
    short: "NE",
    label: "नेपाली",
    adminLabel: "नेपाली (NE)",
    fullLabel: "नेपाली / Nepali (NE)",
  },
  {
    code: "zh-CN",
    short: "ZH",
    label: "中文",
    adminLabel: "中文 (ZH)",
    fullLabel: "中文 / Chinese (ZH)",
  },
] as const;

export function isSiteLanguageCode(val: unknown): val is SiteLanguageCode {
  return (
    typeof val === "string" &&
    (SITE_LANGUAGE_CODES as readonly string[]).includes(val)
  );
}

export function parseSiteLanguage(
  val: string | null | undefined
): SiteLanguageCode {
  if (val === "zh") return "zh-CN";
  return isSiteLanguageCode(val) ? val : "en";
}

export function getSiteLanguageMeta(
  code: SiteLanguageCode
): SiteLanguageOption {
  return SITE_LANGUAGES.find((item) => item.code === code) ?? SITE_LANGUAGES[0];
}
