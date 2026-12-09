"use client";

import Link from "next/link";
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Mail,
  Minus,
  Mountain,
  Plus,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { TripDTO } from "@/lib/types";
import {
  bookingTotal,
  clampTravellers,
  formatDisplayPricesInline,
  resolveDisplayPrices,
  scaleCurrencyPrice,
} from "@/lib/booking";
import { resolveTierPrice } from "@/lib/weather-locations";
import {
  getStoredUtmParams,
  trackBeginBooking,
  trackCompleteBooking,
  trackGenerateLead,
  trackWhatsAppClick,
} from "@/lib/analytics";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;

const emptySubscribe = () => () => {};
let cachedClientDay: string | null = null;

function getClientDaySnapshot(): string {
  if (!cachedClientDay) {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    cachedClientDay = `${y}-${m}-${d}`;
  }
  return cachedClientDay;
}

function getServerDaySnapshot(): string | null {
  return null;
}

function getClientOriginSnapshot(): string | null {
  return typeof window !== "undefined" ? window.location.origin : null;
}

function getServerOriginSnapshot(): string | null {
  return null;
}

function toIsoDate(year: number, month0: number, day: number): string {
  return `${year}-${String(month0 + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function parseIsoParts(iso: string): { year: number; month0: number; day: number } {
  const [y, m, d] = iso.split("-").map(Number);
  return {
    year: y || 2026,
    month0: (m || 1) - 1,
    day: d || 1,
  };
}

function fmtDisplayDate(iso: string): string {
  const { year, month0, day } = parseIsoParts(iso);
  return new Date(year, month0, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function toUtcDate(iso: string): Date {
  const { year, month0, day } = parseIsoParts(iso);
  return new Date(Date.UTC(year, month0, day));
}

export function BookingPanel({
  trip,
  whatsappNumber,
  bookingWhatsappNumber,
  contactEmail,
  expertAdviceAvatarUrl,
  externalDateIso,
  externalDateNonce,
}: {
  trip: TripDTO;
  whatsappNumber?: string;
  bookingWhatsappNumber?: string;
  contactEmail?: string;
  expertAdviceAvatarUrl?: string | null;
  externalDateIso?: string | null;
  externalDateNonce?: number;
}) {
  return (
    <BookingPanelInner
      key={trip.slug}
      trip={trip}
      whatsappNumber={whatsappNumber}
      bookingWhatsappNumber={bookingWhatsappNumber}
      contactEmail={contactEmail}
      expertAdviceAvatarUrl={expertAdviceAvatarUrl}
      externalDateIso={externalDateIso}
      externalDateNonce={externalDateNonce}
    />
  );
}

function BookingPanelInner({
  trip,
  whatsappNumber,
  bookingWhatsappNumber,
  contactEmail,
  expertAdviceAvatarUrl,
  externalDateIso,
  externalDateNonce,
}: {
  trip: TripDTO;
  whatsappNumber?: string;
  bookingWhatsappNumber?: string;
  contactEmail?: string;
  expertAdviceAvatarUrl?: string | null;
  externalDateIso?: string | null;
  externalDateNonce?: number;
}) {
  const clientDay = useSyncExternalStore(
    emptySubscribe,
    getClientDaySnapshot,
    getServerDaySnapshot
  );
  const clientOrigin = useSyncExternalStore(
    emptySubscribe,
    getClientOriginSnapshot,
    getServerOriginSnapshot
  );

  const todayIso = clientDay ?? "2026-01-01";
  const todayParts = useMemo(() => parseIsoParts(todayIso), [todayIso]);

  const dbDepartures = useMemo(() => {
    return (trip.departures || [])
      .filter((d) => d.status !== "CANCELLED" && d.status !== "SOLD_OUT")
      .map((d) => ({
        id: d.id,
        isoDate: d.startDate.slice(0, 10),
        priceOverride: d.priceOverride ?? null,
      }));
  }, [trip.departures]);

  const [selectedDateIso, setSelectedDateIso] = useState<string | null>(null);
  const activeDateIso = selectedDateIso ?? clientDay;

  const [calendarOpen, setCalendarOpen] = useState(false);
  const [viewYear, setViewYear] = useState<number>(() => todayParts.year);
  const [viewMonth, setViewMonth] = useState<number>(() => todayParts.month0);
  const calendarContainerRef = useRef<HTMLDivElement>(null);

  const maxGroupCapacity = useMemo(
    () =>
      Math.max(
        trip.groupMax,
        ...(trip.priceTiers || []).map((t) => t.maxGroup)
      ),
    [trip.groupMax, trip.priceTiers]
  );

  const [travellers, setTravellers] = useState(() =>
    clampTravellers(1, maxGroupCapacity)
  );
  const [step, setStep] = useState<
    "quote" | "details" | "inquiry" | "done" | "inquiry_done"
  >("quote");
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    notes: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [reference, setReference] = useState("");
  const [confirmedTotal, setConfirmedTotal] = useState<number | null>(null);

  useEffect(() => {
    if (!externalDateIso) return;
    setSelectedDateIso(externalDateIso);
    const parts = parseIsoParts(externalDateIso);
    setViewYear(parts.year);
    setViewMonth(parts.month0);
    setCalendarOpen(false);
    setStep((prev) =>
      prev === "done" || prev === "inquiry_done" ? "quote" : prev
    );
  }, [externalDateIso, externalDateNonce]);

  useEffect(() => {
    if (!calendarOpen) return;
    function handleOutside(e: MouseEvent) {
      if (
        calendarContainerRef.current &&
        !calendarContainerRef.current.contains(e.target as Node)
      ) {
        setCalendarOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setCalendarOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [calendarOpen]);

  const matchedDeparture = activeDateIso
    ? dbDepartures.find((d) => d.isoDate === activeDateIso) ?? null
    : null;
  const tierResult = useMemo(
    () => resolveTierPrice(trip.price, trip.priceTiers || [], travellers),
    [trip.price, trip.priceTiers, travellers]
  );
  const activeUnitPrice = matchedDeparture?.priceOverride ?? tierResult.price;
  const activeUnitUsd =
    matchedDeparture?.priceOverride !== null &&
    matchedDeparture?.priceOverride !== undefined
      ? scaleCurrencyPrice(trip.price, activeUnitPrice, trip.priceUsd)
      : tierResult.matchedTier
        ? tierResult.priceUsd ??
          scaleCurrencyPrice(trip.price, tierResult.price, trip.priceUsd)
        : (trip.priceUsd ?? null);
  const activeUnitEur =
    matchedDeparture?.priceOverride !== null &&
    matchedDeparture?.priceOverride !== undefined
      ? scaleCurrencyPrice(trip.price, activeUnitPrice, trip.priceEur)
      : tierResult.matchedTier
        ? tierResult.priceEur ??
          scaleCurrencyPrice(trip.price, tierResult.price, trip.priceEur)
        : (trip.priceEur ?? null);
  const hasGroupDiscount =
    !matchedDeparture?.priceOverride &&
    Boolean(tierResult.matchedTier) &&
    tierResult.price < trip.price;
  const effectiveTravellers = clampTravellers(travellers, maxGroupCapacity);
  const total = bookingTotal(activeUnitPrice, travellers, maxGroupCapacity);
  const unitDisplayPrices = useMemo(
    () =>
      resolveDisplayPrices({
        priceNpr: activeUnitPrice,
        priceUsd: activeUnitUsd,
        priceEur: activeUnitEur,
        mode: trip.priceCurrencyDisplay,
      }),
    [activeUnitPrice, activeUnitUsd, activeUnitEur, trip.priceCurrencyDisplay]
  );
  const totalDisplayPrices = useMemo(
    () =>
      resolveDisplayPrices({
        priceNpr: activeUnitPrice,
        priceUsd: activeUnitUsd,
        priceEur: activeUnitEur,
        mode: trip.priceCurrencyDisplay,
        multiplier: effectiveTravellers,
      }),
    [
      activeUnitPrice,
      activeUnitUsd,
      activeUnitEur,
      trip.priceCurrencyDisplay,
      effectiveTravellers,
    ]
  );

  const minYear = todayParts.year;
  const maxYear = todayParts.year + 3;
  const yearOptions = useMemo(
    () => [minYear, minYear + 1, minYear + 2, maxYear],
    [minYear, maxYear]
  );

  const isPrevMonthDisabled =
    viewYear < minYear ||
    (viewYear === minYear && viewMonth <= todayParts.month0);
  const isNextMonthDisabled =
    viewYear > maxYear || (viewYear === maxYear && viewMonth >= 11);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number; iso: string } | null> = [];
    for (let i = 0; i < firstWeekday; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({ day, iso: toIsoDate(viewYear, viewMonth, day) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);

  useEffect(() => {
    setAvatarLoadFailed(false);
  }, [expertAdviceAvatarUrl]);

  const displayWhatsappNumber = useMemo(() => {
    const raw = (bookingWhatsappNumber || whatsappNumber || "").trim();
    return raw || "+9779800000000";
  }, [bookingWhatsappNumber, whatsappNumber]);

  const displayContactEmail = useMemo(() => {
    const raw = (contactEmail || "").trim();
    return raw || "info@nepalsocietytreks.com";
  }, [contactEmail]);

  const cleanBookingWhatsapp = useMemo(() => {
    const raw = displayWhatsappNumber.replace(/[^0-9]/g, "");
    return raw || "9779800000000";
  }, [displayWhatsappNumber]);

  const priceMode = trip.priceDisplayMode ?? "FIXED";
  const isPriceHidden = priceMode === "HIDDEN";
  const isStartingFrom = priceMode === "STARTING_FROM";

  const whatsappHref = `https://wa.me/${cleanBookingWhatsapp}?text=${encodeURIComponent(
    `Hi Nepal Society Treks, I have a question about ${trip.name}.`
  )}`;

  const { whatsappBookingHref, whatsappEnquiryHref, mailtoHref } = useMemo(() => {
    const countryLabel =
      trip.country.charAt(0).toUpperCase() + trip.country.slice(1);
    const dateLabel = activeDateIso
      ? fmtDisplayDate(activeDateIso)
      : "Flexible";
    const unitPriceLabel = formatDisplayPricesInline(unitDisplayPrices);
    const totalPriceLabel = formatDisplayPricesInline(totalDisplayPrices);
    const priceLine = isPriceHidden
      ? "Price: Price on Request (Please share a custom quote)"
      : isStartingFrom
        ? `Price: Starting from ${unitPriceLabel} / person (Est. Total from ${totalPriceLabel})`
        : `Price: ${unitPriceLabel} / person (Total: ${totalPriceLabel})`;
    const packageUrl = clientOrigin
      ? `${clientOrigin}/destinations/${trip.slug}`
      : `/destinations/${trip.slug}`;

    const detailLines = [
      `Package: ${trip.name}`,
      `Duration: ${trip.days} ${trip.days === 1 ? "Day" : "Days"}`,
      `Destination: ${trip.area} (${countryLabel})`,
      `Difficulty: ${trip.difficulty} | Max Altitude: ${trip.maxAltitude.toLocaleString("en-US")} m`,
      `Preferred Departure Date: ${dateLabel}`,
      `Travellers: ${travellers} ${travellers === 1 ? "person" : "people"}`,
      priceLine,
      `Package Link: ${packageUrl}`,
    ];

    const buildWhatsappUrl = (greeting: string, closing: string) =>
      `https://wa.me/${cleanBookingWhatsapp}?text=${encodeURIComponent(
        [greeting, "", ...detailLines, "", closing].join("\n")
      )}`;

    const mailSubject = `Trip Enquiry: ${trip.name}`;
    const mailBody = [
      "Hello Nepal Society Treks,",
      "",
      "I would like to enquire about the following package:",
      "",
      ...detailLines,
      "",
      "Questions / Preferences:",
      "- ",
    ].join("\n");

    return {
      whatsappBookingHref: buildWhatsappUrl(
        "Hello Nepal Society Treks, I would like to book the following package:",
        "Please share availability and booking details."
      ),
      whatsappEnquiryHref: buildWhatsappUrl(
        "Hello Nepal Society Treks, I have an enquiry about the following package:",
        "Could you please share more details, itinerary options, and availability?"
      ),
      mailtoHref: `mailto:${displayContactEmail}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(mailBody)}`,
    };
  }, [
    unitDisplayPrices,
    totalDisplayPrices,
    activeDateIso,
    cleanBookingWhatsapp,
    displayContactEmail,
    clientOrigin,
    isPriceHidden,
    isStartingFrom,
    travellers,
    trip.area,
    trip.country,
    trip.days,
    trip.difficulty,
    trip.maxAltitude,
    trip.name,
    trip.slug,
  ]);

  const handleToggleCalendar = () => {
    if (!calendarOpen) {
      const targetIso = activeDateIso ?? todayIso;
      const parts = parseIsoParts(targetIso);
      setViewYear(parts.year);
      setViewMonth(parts.month0);
    }
    setCalendarOpen((prev) => !prev);
  };

  const handlePrevMonth = () => {
    if (isPrevMonthDisabled) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (isNextMonthDisabled) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleYearChange = (nextYear: number) => {
    setViewYear(nextYear);
    if (nextYear === minYear && viewMonth < todayParts.month0) {
      setViewMonth(todayParts.month0);
    }
  };

  const submitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.name || form.name.trim().length < 2) {
      errs.name = "Please enter your full name";
    }
    if (
      !form.email ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      errs.email = "Please enter a valid email address";
    }
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setErrors({});
    setSubmitError("");
    setSubmitting(true);

    const chosenUtcDate = activeDateIso ? toUtcDate(activeDateIso) : null;

    try {
      const utm = getStoredUtmParams();
      if (step === "inquiry") {
        const res = await fetch("/api/inquiries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "TRIP_INQUIRY",
            fullName: form.name.trim(),
            email: form.email.trim(),
            phone: form.phone.trim() || null,
            whatsapp: form.phone.trim() || null,
            routeName: trip.name,
            tripSlug: trip.slug,
            preferredDate: chosenUtcDate ? chosenUtcDate.toISOString() : null,
            groupSize: travellers,
            message: form.notes.trim() || null,
            sourcePage: `/destinations/${trip.slug}`,
            ...utm,
          }),
        });

        const json = (await res.json()) as {
          ok: boolean;
          reference?: string;
          error?: string;
        };

        if (!res.ok || !json.ok || !json.reference) {
          setSubmitError(
            json.error || "Unable to send your enquiry right now."
          );
          return;
        }

        setReference(json.reference);
        trackGenerateLead({
          leadType: "trip_inquiry",
          interest: trip.name,
          sourcePage: `/destinations/${trip.slug}`,
        });
        setStep("inquiry_done");
        return;
      }

      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tripSlug: trip.slug,
          departureId: matchedDeparture?.id ?? null,
          departureDate: chosenUtcDate ? chosenUtcDate.toISOString() : null,
          isCustomDate: !matchedDeparture,
          travellers,
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || null,
          notes: form.notes.trim() || null,
          sourcePage: `/destinations/${trip.slug}`,
          ...utm,
        }),
      });

      const json = (await res.json()) as {
        ok: boolean;
        reference?: string;
        totalAmount?: number;
        error?: string;
      };

      if (!res.ok || !json.ok || !json.reference) {
        setSubmitError(
          json.error || "Unable to complete booking request right now."
        );
        return;
      }

      const finalTotal = json.totalAmount ?? total;
      setReference(json.reference);
      setConfirmedTotal(finalTotal);
      trackCompleteBooking({
        reference: json.reference,
        tripSlug: trip.slug,
        tripName: trip.name,
        totalAmount: finalTotal,
        travellers,
      });
      setStep("done");
    } catch {
      setSubmitError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      id="book"
      className="scroll-mt-[56px] rounded-[8px] border border-[#e6dfd3] bg-white shadow-xs text-[#1c1917] font-sans"
    >
      {/* Top Himalayan Heritage Trim */}
      <div
        aria-hidden="true"
        className="h-[2.5px] w-full rounded-t-[8px] bg-gradient-to-r from-[#0f4c81] via-[#c89b3c] to-[#0f4c81] opacity-90"
      />
      {/* Top Header */}
      <div className="px-4 py-3 border-b border-[#ece5d8] flex items-center justify-between gap-3">
        <h2 className="font-heading text-[16px] font-semibold tracking-tight text-slate-900">
          Start Booking
        </h2>
        <span className="rounded-[4px] bg-[#faf5e8] border border-[#e5d5b3] px-2 py-0.5 text-[11.5px] font-medium text-[#0f4c81] tabular-nums">
          {trip.days} {trip.days === 1 ? "Day" : "Days"}
        </span>
      </div>

      {step === "quote" && (
        <div className="p-4 space-y-3.5">
          {/* Departure Date Calendar Picker */}
          <div ref={calendarContainerRef} className="relative">
            <label
              htmlFor="booking-departure-trigger"
              className="block text-[11.5px] font-medium text-slate-500 mb-1.5"
            >
              Departure Date
            </label>
            <button
              id="booking-departure-trigger"
              type="button"
              aria-expanded={calendarOpen}
              aria-haspopup="dialog"
              onClick={handleToggleCalendar}
              className={`w-full rounded-[6px] border bg-white px-3 py-2 text-[13.5px] font-medium text-slate-900 flex items-center justify-between transition-colors cursor-pointer ${
                calendarOpen
                  ? "border-[var(--brand-primary)] ring-2 ring-[var(--brand-primary)]/15"
                  : "border-stone-300 hover:border-[var(--brand-primary)]/60"
              }`}
            >
              <span>
                {activeDateIso ? fmtDisplayDate(activeDateIso) : "Select date"}
              </span>
              <Calendar className="h-4 w-4 text-[var(--brand-primary)] shrink-0" />
            </button>

            {calendarOpen && (
              <div
                role="dialog"
                aria-label="Choose departure date"
                className="absolute left-0 top-full mt-2 z-50 w-[290px] max-w-full rounded-[8px] border border-stone-200 bg-white p-3.5 shadow-[0_16px_40px_-10px_rgba(15,76,129,0.2)]"
              >
                {/* Calendar Month / Year Header */}
                <div className="flex items-center justify-between gap-1.5 mb-2.5">
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    disabled={isPrevMonthDisabled}
                    aria-label="Previous month"
                    className="grid h-7 w-7 place-items-center rounded-[6px] text-slate-500 hover:bg-slate-100 hover:text-[var(--brand-primary)] disabled:opacity-30 cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <div className="flex items-center gap-1">
                    <select
                      aria-label="Month"
                      value={viewMonth}
                      onChange={(e) => setViewMonth(Number(e.target.value))}
                      className="rounded-[6px] border border-transparent bg-transparent px-1.5 py-1 text-xs font-semibold text-slate-900 hover:bg-slate-100 focus:border-[var(--brand-primary)] focus:outline-none cursor-pointer"
                    >
                      {MONTH_NAMES.map((name, idx) => {
                        const isPastMonth =
                          viewYear === minYear && idx < todayParts.month0;
                        return (
                          <option
                            key={name}
                            value={idx}
                            disabled={isPastMonth}
                          >
                            {name}
                          </option>
                        );
                      })}
                    </select>

                    <select
                      aria-label="Year"
                      value={viewYear}
                      onChange={(e) => handleYearChange(Number(e.target.value))}
                      className="rounded-[6px] border border-transparent bg-transparent px-1.5 py-1 text-xs font-semibold text-slate-900 hover:bg-slate-100 focus:border-[var(--brand-primary)] focus:outline-none cursor-pointer tabular-nums"
                    >
                      {yearOptions.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleNextMonth}
                    disabled={isNextMonthDisabled}
                    aria-label="Next month"
                    className="grid h-7 w-7 place-items-center rounded-[6px] text-slate-500 hover:bg-slate-100 hover:text-[var(--brand-primary)] disabled:opacity-30 cursor-pointer transition-colors"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                {/* Weekday Row */}
                <div className="grid grid-cols-7 gap-y-1 text-center mb-1">
                  {WEEKDAYS.map((wd) => (
                    <span
                      key={wd}
                      className="text-[11px] font-medium text-slate-400 py-1"
                    >
                      {wd}
                    </span>
                  ))}
                </div>

                {/* Days Grid */}
                <div className="grid grid-cols-7 gap-y-1 text-center">
                  {calendarCells.map((cell, idx) => {
                    if (!cell) {
                      return <span key={`empty-${idx}`} className="h-8" />;
                    }
                    const isPast = Boolean(clientDay && cell.iso < todayIso);
                    const isSelected = cell.iso === activeDateIso;
                    const isToday = Boolean(clientDay && cell.iso === todayIso);

                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        disabled={isPast}
                        onClick={() => {
                          setSelectedDateIso(cell.iso);
                          setCalendarOpen(false);
                        }}
                        aria-label={fmtDisplayDate(cell.iso)}
                        aria-pressed={isSelected}
                        className={`h-8 w-8 mx-auto rounded-[6px] text-xs tabular-nums transition-colors ${
                          isPast
                            ? "text-slate-300 cursor-not-allowed"
                            : isSelected
                              ? "bg-[var(--brand-primary)] text-white font-semibold shadow-2xs cursor-pointer"
                              : isToday
                                ? "border border-[var(--brand-primary)]/40 text-[var(--brand-primary)] font-semibold hover:bg-[var(--brand-primary)]/10 cursor-pointer"
                                : "text-slate-800 font-medium hover:bg-[var(--brand-primary)]/10 hover:text-[var(--brand-primary)] cursor-pointer"
                        }`}
                      >
                        {cell.day}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Travellers Stepper + Price Per Person */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Fewer travellers"
                onClick={() =>
                  setTravellers((t) =>
                    clampTravellers(t - 1, maxGroupCapacity)
                  )
                }
                disabled={travellers <= 1}
                className="grid h-8 w-8 place-items-center rounded-[6px] border border-stone-200 bg-white text-slate-800 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:opacity-35 cursor-pointer transition-colors"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span
                className="grid h-8 w-8 place-items-center rounded-[6px] border border-[#e6dfd3] bg-[#faf7f1] text-xs font-semibold text-slate-900 tabular-nums"
                aria-live="polite"
              >
                {travellers}
              </span>
              <button
                type="button"
                aria-label="More travellers"
                onClick={() =>
                  setTravellers((t) =>
                    clampTravellers(t + 1, maxGroupCapacity)
                  )
                }
                disabled={travellers >= maxGroupCapacity}
                className="grid h-8 w-8 place-items-center rounded-[6px] border border-stone-200 bg-white text-slate-800 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:opacity-35 cursor-pointer transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="text-right">
              {isPriceHidden ? (
                <>
                  <p className="text-[15.5px] font-semibold text-slate-900 leading-tight">
                    Price on Request
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Quote via WhatsApp
                  </p>
                </>
              ) : (
                <>
                  {isStartingFrom && (
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--brand-primary)] leading-tight mb-0.5">
                      Starting from
                    </p>
                  )}
                  <p className="text-[16px] font-semibold text-slate-900 tabular-nums leading-tight">
                    {unitDisplayPrices[0]?.formatted}
                  </p>
                  {unitDisplayPrices.length > 1 && (
                    <p className="mt-0.5 text-[11.5px] font-medium text-slate-600 tabular-nums leading-tight">
                      {unitDisplayPrices
                        .slice(1)
                        .map((p) => p.formatted)
                        .join(" · ")}
                    </p>
                  )}
                  <div className="mt-0.5 flex items-center justify-end gap-1.5">
                    {hasGroupDiscount && (
                      <span className="rounded-[4px] bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Group rate
                      </span>
                    )}
                    <p className="text-[11.5px] text-slate-500">Per person</p>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Total Row */}
          {!isPriceHidden && (
            <div className="border-t border-stone-200 pt-3 flex items-baseline justify-between gap-3">
              <span className="text-[13px] font-medium text-slate-600">
                {isStartingFrom ? "Starting from" : "Total"}
              </span>
              <div className="text-right">
                <span className="block font-heading text-[18px] font-semibold text-[var(--brand-primary)] tabular-nums">
                  {totalDisplayPrices[0]?.formatted}
                </span>
                {totalDisplayPrices.length > 1 && (
                  <span className="block text-[11.5px] font-medium text-slate-600 tabular-nums">
                    {totalDisplayPrices
                      .slice(1)
                      .map((p) => p.formatted)
                      .join(" · ")}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2.5 pt-0.5">
            <a
              href={whatsappEnquiryHref}
              target="_blank"
              rel="noopener noreferrer"
              data-whatsapp-trip-enquiry="true"
              onClick={() => {
                setCalendarOpen(false);
                trackGenerateLead({
                  leadType: "trip_inquiry",
                  interest: trip.name,
                  sourcePage: `/destinations/${trip.slug}`,
                });
                trackWhatsAppClick(`trip_enquiry_${trip.slug}`);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-[6px] border border-[var(--brand-primary)] bg-white hover:bg-[var(--brand-primary)]/5 px-3 py-2 text-[12.5px] font-semibold text-[var(--brand-primary)] transition-colors cursor-pointer"
            >
              <WhatsAppIcon className="h-4 w-4 shrink-0 text-[#25D366]" />
              <span>Trip Enquiry</span>
            </a>
            <a
              href={whatsappBookingHref}
              target="_blank"
              rel="noopener noreferrer"
              data-whatsapp-book-now="true"
              onClick={() => {
                setCalendarOpen(false);
                trackBeginBooking({
                  slug: trip.slug,
                  name: trip.name,
                  totalAmount: isPriceHidden ? 0 : total,
                  travellers,
                });
                trackWhatsAppClick(`booking_now_${trip.slug}`);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-[6px] bg-[var(--brand-primary)] hover:opacity-95 px-3 py-2 text-[12.5px] font-semibold text-white transition-opacity shadow-2xs cursor-pointer"
            >
              <WhatsAppIcon className="h-4 w-4 shrink-0 text-white" />
              <span>Book Now</span>
            </a>
          </div>

          <button
            type="button"
            data-email-trip-enquiry="true"
            onClick={() => {
              setCalendarOpen(false);
              setErrors({});
              setSubmitError("");
              setStep("inquiry");
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-[6px] border border-stone-300 bg-[#f8fafc] hover:border-[var(--brand-primary)]/40 hover:bg-white px-3 py-2 text-[12.5px] font-semibold text-slate-700 hover:text-[var(--brand-primary)] transition-colors cursor-pointer"
          >
            <Mail className="h-3.5 w-3.5 shrink-0 text-[var(--brand-primary)]" />
            <span>Enquire via Email</span>
          </button>
        </div>
      )}

      {(step === "details" || step === "inquiry") && (
        <form onSubmit={submitForm} className="p-4 space-y-3" noValidate>
          <div className="rounded-[6px] bg-[#faf7f1] border border-[#e6dfd3] px-3 py-2 text-xs text-slate-600 flex items-center justify-between gap-2">
            <span className="truncate font-medium">
              {activeDateIso ? fmtDisplayDate(activeDateIso) : "Flexible date"}{" "}
              · {travellers} {travellers === 1 ? "guest" : "guests"}
            </span>
            <span className="font-semibold text-[var(--brand-primary)] tabular-nums shrink-0">
              {isPriceHidden
                ? "Custom quote"
                : isStartingFrom
                  ? `From ${formatDisplayPricesInline(totalDisplayPrices)}`
                  : formatDisplayPricesInline(totalDisplayPrices)}
            </span>
          </div>

          <div className="space-y-1">
            <p className="text-[13px] font-semibold text-slate-900">
              {step === "inquiry"
                ? "Trip Enquiry via Email"
                : "Complete your booking request"}
            </p>
            {step === "inquiry" && (
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                <span className="truncate">To: {displayContactEmail}</span>
                <a
                  href={mailtoHref}
                  data-mailto-trip-enquiry="true"
                  className="shrink-0 font-semibold text-[var(--brand-primary)] hover:underline"
                >
                  Open email app
                </a>
              </div>
            )}
          </div>

          {(
            [
              ["name", "Full name", "text"],
              ["email", "Email address", "email"],
              ["phone", "Phone / WhatsApp (optional)", "tel"],
            ] as const
          ).map(([key, label, type]) => (
            <div key={key}>
              <input
                type={type}
                placeholder={label}
                aria-label={label}
                value={form[key]}
                onChange={(e) =>
                  setForm((f) => ({ ...f, [key]: e.target.value }))
                }
                className={`w-full rounded-[6px] border bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/15 ${
                  errors[key] ? "border-[#ba1a1a]" : "border-stone-300"
                }`}
              />
              {errors[key] && (
                <p className="mt-1 text-[11px] text-[#ba1a1a]">{errors[key]}</p>
              )}
            </div>
          ))}

          <textarea
            placeholder={
              step === "inquiry"
                ? "What would you like to know? (dates, custom itinerary, fitness, permits…)"
                : "Any notes? (dietary needs, hotel preference, prior altitude experience…)"
            }
            aria-label="Notes"
            rows={2}
            value={form.notes}
            onChange={(e) =>
              setForm((f) => ({ ...f, notes: e.target.value }))
            }
            className="w-full resize-none rounded-[6px] border border-stone-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/15"
          />

          {submitError && (
            <p className="text-xs text-[#ba1a1a] font-medium">{submitError}</p>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setErrors({});
                setSubmitError("");
                setStep("quote");
              }}
              className="rounded-[6px] border border-stone-300 px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer transition-colors"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-[6px] bg-[var(--brand-primary)] py-2 text-xs font-semibold text-white hover:opacity-95 shadow-2xs cursor-pointer transition-opacity disabled:opacity-60"
            >
              {step === "inquiry" && <Mail className="h-3.5 w-3.5 shrink-0" />}
              <span>
                {submitting
                  ? "Sending..."
                  : step === "inquiry"
                    ? "Send Email Enquiry"
                    : "Confirm Booking"}
              </span>
            </button>
          </div>
        </form>
      )}

      {(step === "done" || step === "inquiry_done") && (
        <div className="p-5 text-center space-y-2.5">
          <div className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-emerald-600 text-white shadow-2xs">
            <Check className="h-5 w-5" />
          </div>
          <h3 className="font-heading text-[18px] font-semibold text-slate-900">
            {step === "inquiry_done" ? "Email Enquiry Sent" : "Booking Request Sent"}
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Thank you, {form.name.split(" ")[0]}. Our Kathmandu team has
            received your{" "}
            {step === "inquiry_done" ? "question about" : "booking request for"}{" "}
            <strong className="text-slate-900">{trip.name}</strong>
            {activeDateIso ? ` (${fmtDisplayDate(activeDateIso)})` : ""} and
            will reply shortly.
          </p>
          <div className="pt-1">
            <span className="inline-block rounded-[6px] bg-[#f8fafc] border border-stone-200 px-2.5 py-1 text-xs font-semibold text-[var(--brand-primary)] tabular-nums">
              Ref: {reference}
            </span>
          </div>
          {step === "done" && (
            <p className="text-base font-bold text-[var(--brand-primary)] tabular-nums">
              Total:{" "}
              {formatDisplayPricesInline(
                resolveDisplayPrices({
                  priceNpr: confirmedTotal ?? total,
                  priceUsd:
                    activeUnitUsd !== null
                      ? scaleCurrencyPrice(
                          total,
                          confirmedTotal ?? total,
                          activeUnitUsd * effectiveTravellers
                        )
                      : null,
                  priceEur:
                    activeUnitEur !== null
                      ? scaleCurrencyPrice(
                          total,
                          confirmedTotal ?? total,
                          activeUnitEur * effectiveTravellers
                        )
                      : null,
                  mode: trip.priceCurrencyDisplay,
                })
              )}
            </p>
          )}
          <button
            type="button"
            onClick={() => setStep("quote")}
            className="mt-1 inline-block text-xs font-semibold text-[var(--brand-primary)] hover:underline cursor-pointer"
          >
            Back to booking options
          </button>
        </div>
      )}

      {/* Bottom Expert Help Strip */}
      <div className="rounded-b-[8px] border-t border-stone-100 bg-[#f8fafc] px-5 py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {expertAdviceAvatarUrl && !avatarLoadFailed ? (
            <div className="h-12 w-12 rounded-full overflow-hidden border-2 border-white ring-1 ring-[var(--brand-primary)]/20 bg-slate-100 shrink-0 shadow-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={expertAdviceAvatarUrl}
                alt="Trek Expert"
                data-expert-advice-avatar="true"
                onError={() => setAvatarLoadFailed(true)}
                className="h-full w-full object-cover object-top"
              />
            </div>
          ) : (
            <div className="h-11 w-11 rounded-full border border-[var(--brand-primary)]/20 bg-white grid place-items-center shrink-0 shadow-2xs">
              <Mountain className="h-5 w-5 text-[var(--brand-primary)]" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs text-slate-500 leading-tight">
              Quick help?
            </p>
            <Link
              href="/contact"
              className="text-[14px] font-semibold text-slate-900 hover:text-[var(--brand-primary)] transition-colors truncate block"
            >
              Expert Advice
            </Link>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              data-expert-advice-whatsapp="true"
              onClick={() => trackWhatsAppClick(`booking_panel_number_${trip.slug}`)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--brand-primary)] hover:underline tabular-nums truncate mt-0.5"
            >
              <WhatsAppIcon className="h-3.5 w-3.5 shrink-0 text-[#25D366]" />
              <span>{displayWhatsappNumber}</span>
            </a>
          </div>
        </div>
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackWhatsAppClick(`booking_panel_${trip.slug}`)}
          aria-label="Chat with a trek expert on WhatsApp"
          className="h-10 w-10 rounded-full bg-[#25D366] text-white hover:bg-[#1fa855] shadow-xs grid place-items-center transition-colors shrink-0"
        >
          <WhatsAppIcon className="h-5 w-5" />
        </a>
      </div>
    </div>
  );
}
