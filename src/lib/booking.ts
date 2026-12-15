/** Booking rules shared by the booking panel. */

import type { TripCurrencyDisplayMode } from "./types";

export const USD_EXCHANGE_RATE = 135;

export function formatRs(amount: number): string {
  return `Rs. ${new Intl.NumberFormat("en-IN").format(Math.round(amount))}`;
}

export function formatUsd(amount: number): string {
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}

export function formatEur(amount: number): string {
  return `€${Math.round(amount).toLocaleString("en-US")}`;
}

export interface DisplayPriceItem {
  code: "NPR" | "USD" | "EUR";
  formatted: string;
  amount: number;
}

export function scaleCurrencyPrice(
  baseNpr: number,
  effectiveNpr: number,
  baseCurrency?: number | null
): number | null {
  if (baseCurrency === null || baseCurrency === undefined || baseCurrency <= 0) {
    return null;
  }
  if (baseNpr <= 0 || effectiveNpr === baseNpr) {
    return Math.round(baseCurrency);
  }
  return Math.round(baseCurrency * (effectiveNpr / baseNpr));
}

export function resolveDisplayPrices(opts: {
  priceNpr: number;
  priceUsd?: number | null;
  priceEur?: number | null;
  mode?: TripCurrencyDisplayMode | string | null;
  multiplier?: number;
}): DisplayPriceItem[] {
  const mult = opts.multiplier ?? 1;
  const nprAmount = Math.round(opts.priceNpr * mult);
  const npr: DisplayPriceItem = {
    code: "NPR",
    amount: nprAmount,
    formatted: formatRs(nprAmount),
  };

  const usdAmount =
    opts.priceUsd !== null && opts.priceUsd !== undefined && opts.priceUsd > 0
      ? Math.round(opts.priceUsd * mult)
      : null;
  const usd: DisplayPriceItem | null =
    usdAmount !== null
      ? {
          code: "USD",
          amount: usdAmount,
          formatted: formatUsd(usdAmount),
        }
      : null;

  const eurAmount =
    opts.priceEur !== null && opts.priceEur !== undefined && opts.priceEur > 0
      ? Math.round(opts.priceEur * mult)
      : null;
  const eur: DisplayPriceItem | null =
    eurAmount !== null
      ? {
          code: "EUR",
          amount: eurAmount,
          formatted: formatEur(eurAmount),
        }
      : null;

  switch (opts.mode) {
    case "USD":
      return usd ? [usd] : [npr];
    case "EUR":
      return eur ? [eur] : [npr];
    case "ALL":
      return [npr, ...(usd ? [usd] : []), ...(eur ? [eur] : [])];
    default:
      return [npr];
  }
}

export function formatDisplayPricesInline(
  items: DisplayPriceItem[],
  separator = " / "
): string {
  return items.map((item) => item.formatted).join(separator);
}

/** Travellers are always between 1 and the trip's maximum group size. */
export function clampTravellers(n: number, groupMax: number): number {
  if (!Number.isFinite(n)) return 1;
  return Math.min(Math.max(Math.round(n), 1), Math.max(groupMax, 1));
}

/** Total quote = per-person price × travellers (no hidden fees). */
export function bookingTotal(pricePerPerson: number, travellers: number, groupMax: number): number {
  return pricePerPerson * clampTravellers(travellers, groupMax);
}

/**
 * Fixed departures fall on the 1st and 15th of each month inside the trip's season,
 * strictly after `from`.
 */
export function upcomingDepartures(from: Date, seasonMonths: number[], count = 6): Date[] {
  const out: Date[] = [];
  const cursor = new Date(from.getFullYear(), from.getMonth(), 1);
  for (let guard = 0; guard < 36 && out.length < count; guard++) {
    const month = cursor.getMonth() + 1;
    if (seasonMonths.includes(month)) {
      for (const day of [1, 15]) {
        const d = new Date(cursor.getFullYear(), cursor.getMonth(), day);
        if (d > from && out.length < count) out.push(d);
      }
    }
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return out;
}

export function bookingReference(slug: string, date: Date): string {
  const code = slug
    .split("-")
    .map((w) => w[0])
    .join("")
    .slice(0, 4)
    .toUpperCase();
  const stamp = `${date.getFullYear().toString().slice(2)}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;
  return `KH-${code}-${stamp}`;
}
