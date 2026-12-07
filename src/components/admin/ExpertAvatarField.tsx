"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, Loader2, Mountain, Trash2, UploadCloud, X } from "lucide-react";
import { authFetch } from "@/lib/auth/client";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";

export interface ExpertAvatarFieldProps {
  value: string;
  onChange: (nextUrl: string) => void;
  onUploaded?: (nextUrl: string) => void | Promise<void>;
  onRemoved?: () => void | Promise<void>;
  whatsappNumber?: string;
  disabled?: boolean;
}

export default function ExpertAvatarField({
  value,
  onChange,
  onUploaded,
  onRemoved,
  whatsappNumber = "+9779800000000",
  disabled = false,
}: ExpertAvatarFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [imgError, setImgError] = useState(false);

  const trimmedUrl = value.trim();
  const hasPhoto = trimmedUrl.length > 0 && !imgError;

  useEffect(() => {
    setImgError(false);
  }, [trimmedUrl]);

  useEffect(() => {
    if (!previewOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPreviewOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewOpen]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || disabled) return;

    setUploading(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "about");

      const res = await authFetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as {
        ok?: boolean;
        url?: string;
        error?: string;
      };

      if (!res.ok || !json.ok || !json.url) {
        setUploadError(json.error || "Failed to upload expert photo.");
        return;
      }

      setImgError(false);
      onChange(json.url);
      if (onUploaded) {
        await onUploaded(json.url);
      }
    } catch {
      setUploadError("Network error while uploading expert photo.");
    } finally {
      setUploading(false);
    }
  }

  async function handleRemove() {
    if (disabled || uploading) return;
    setUploadError(null);
    setPreviewOpen(false);
    onChange("");
    if (onRemoved) {
      await onRemoved();
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Live Expert Advice Mini-Preview + Description */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 min-w-0">
          <div className="inline-flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2.5 shadow-2xs shrink-0 min-w-[248px]">
            <div className="flex items-center gap-2.5 min-w-0">
              {hasPhoto ? (
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  title="Click to preview full photo"
                  className="h-11 w-11 rounded-full overflow-hidden border-2 border-white ring-1 ring-[#104b87]/20 bg-slate-100 shrink-0 shadow-xs cursor-pointer hover:ring-[#104b87]/50 transition-all"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={trimmedUrl}
                    alt="Expert advisor preview"
                    onError={() => setImgError(true)}
                    className="h-full w-full object-cover object-top"
                  />
                </button>
              ) : (
                <div className="h-10 w-10 rounded-full border border-[#104b87]/20 bg-white grid place-items-center shrink-0 shadow-2xs">
                  <Mountain className="h-4 w-4 text-[#104b87]" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[11px] text-slate-500 leading-tight">
                  Quick help?
                </p>
                <p className="text-[12.5px] font-semibold text-slate-900 leading-tight">
                  Expert Advice
                </p>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#104b87] tabular-nums mt-0.5">
                  <WhatsAppIcon className="h-3.5 w-3.5 shrink-0 text-[#25D366]" />
                  <span className="truncate">{whatsappNumber}</span>
                </span>
              </div>
            </div>
            <span className="h-9 w-9 rounded-full bg-[#25D366] text-white grid place-items-center shrink-0 shadow-xs">
              <WhatsAppIcon className="h-5 w-5" />
            </span>
          </div>

          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[#1c1917]">
              Expert Advice Advisor Photo
            </h3>
            <p className="text-xs text-[#57534d]">
              Replaces the default mountain icon beside &ldquo;Expert Advice&rdquo; in every trip booking card.
            </p>
          </div>
        </div>

        {/* Upload / Preview / Remove Actions & Compact URL Input */}
        <div className="flex flex-col gap-2 shrink-0 lg:items-end">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            disabled={disabled || uploading}
            data-expert-avatar-input="true"
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-semibold text-[#1c1917] shadow-2xs disabled:opacity-60 cursor-pointer transition-colors"
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#104b87]" />
              ) : (
                <UploadCloud className="h-3.5 w-3.5 text-[#104b87]" />
              )}
              <span>{uploading ? "Uploading..." : "Upload Photo"}</span>
            </button>

            <button
              type="button"
              disabled={!trimmedUrl}
              data-preview-expert-avatar="true"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-100/70 px-3 py-2 text-xs font-semibold text-[#104b87] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Preview Image</span>
            </button>

            {trimmedUrl && (
              <button
                type="button"
                disabled={disabled || uploading}
                onClick={handleRemove}
                data-remove-expert-avatar="true"
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100/70 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-50 cursor-pointer transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>

          <input
            type="text"
            value={value}
            disabled={disabled || uploading}
            onChange={(e) => {
              setUploadError(null);
              onChange(e.target.value);
            }}
            placeholder="/api/uploads/about/... or https://..."
            aria-label="Expert Advice Avatar URL"
            className="w-full sm:w-80 rounded-xl border border-slate-300 bg-[#f8fafc] px-3 py-1.5 text-xs font-mono text-[#1c1917] placeholder:text-slate-400 focus:border-[#104b87] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#104b87]/15 disabled:opacity-60"
          />
        </div>
      </div>

      {uploadError && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
          {uploadError}
        </p>
      )}

      {imgError && trimmedUrl && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-800">
          The current URL could not be loaded as an image preview. Upload a JPG/PNG/WebP photo or check the URL.
        </p>
      )}

      {/* Large Full-Size Preview Modal */}
      {previewOpen && trimmedUrl && (
        <div
          data-expert-avatar-preview-modal="true"
          role="dialog"
          aria-modal="true"
          aria-label="Expert Advice Photo Preview"
          onClick={() => setPreviewOpen(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
              <div>
                <h4 className="font-heading text-base font-bold text-[#1c1917]">
                  Expert Advice Photo Preview
                </h4>
                <p className="text-xs text-[#57534d]">
                  Full-resolution view plus the circular booking card crop.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                aria-label="Close photo preview"
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {/* Full-size Photo */}
              <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={trimmedUrl}
                  alt="Full-size Expert Advice advisor photo"
                  className="max-h-[58vh] w-auto max-w-full rounded-xl object-contain border border-slate-200 bg-slate-50"
                />
              </div>

              {/* Magnified Circular Portrait Crop + Exact Booking Strip Preview */}
              <div className="grid gap-4 sm:grid-cols-2 items-center rounded-xl border border-slate-200 bg-[#f8fafc] p-4">
                <div className="flex items-center gap-3.5">
                  <div className="h-24 w-24 rounded-full overflow-hidden border-2 border-white ring-2 ring-[#104b87]/20 bg-slate-100 shadow-sm shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={trimmedUrl}
                      alt="Circular portrait crop preview"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#104b87]">
                      Portrait Crop (96px)
                    </p>
                    <p className="text-xs text-[#57534d] mt-1 leading-relaxed">
                      Framed from the top so faces stay centered inside the circular badge.
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    Actual Booking Card Size
                  </p>
                  <div className="rounded-lg border border-stone-200 bg-white px-4 py-3 flex items-center justify-between gap-3 shadow-2xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="h-11 w-11 rounded-full overflow-hidden border-2 border-white ring-1 ring-[#104b87]/20 bg-slate-100 shrink-0 shadow-xs">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={trimmedUrl}
                          alt="Trek Expert"
                          className="h-full w-full object-cover object-top"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] text-slate-500 leading-tight">
                          Quick help?
                        </p>
                        <p className="text-[12.5px] font-semibold text-slate-900 truncate">
                          Expert Advice
                        </p>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#104b87] tabular-nums truncate mt-0.5">
                          <WhatsAppIcon className="h-3.5 w-3.5 shrink-0 text-[#25D366]" />
                          <span className="truncate">{whatsappNumber}</span>
                        </span>
                      </div>
                    </div>
                    <span className="h-9 w-9 rounded-full bg-[#25D366] text-white grid place-items-center shrink-0 shadow-xs">
                      <WhatsAppIcon className="h-5 w-5" />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
