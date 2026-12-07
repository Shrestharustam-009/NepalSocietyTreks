"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Award,
  Check,
  Eye,
  EyeOff,
  FileCheck2,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import AdminShell, { type AdminIdentityDTO } from "@/components/admin/AdminShell";
import { authFetch } from "@/lib/auth/client";
import type { CompanyCertificateDTO } from "@/lib/types";

const CERTIFICATE_TYPES = [
  "PAN / VAT Certificate",
  "Company Registration",
  "NTB Tourism License",
  "TAAN Membership",
  "NMA Affiliation",
  "Tax Clearance",
  "Other Certificate",
] as const;

function filenameToTitle(filename: string): string {
  const withoutExt = filename.replace(/\.[^.]+$/, "");
  const cleaned = withoutExt
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "Company Certificate";
  return cleaned.replace(/\b\w/g, (ch) => ch.toUpperCase()).slice(0, 140);
}

export default function AdminCompanyCertificatesClient({
  admin,
  permissions,
  canWrite,
  initialCertificates,
  embedded = false,
}: {
  admin: AdminIdentityDTO;
  permissions: readonly string[];
  canWrite: boolean;
  initialCertificates: CompanyCertificateDTO[];
  embedded?: boolean;
}) {
  const [certificates, setCertificates] =
    useState<CompanyCertificateDTO[]>(initialCertificates);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Quick bulk multi-image uploader state
  const [bulkProgress, setBulkProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);

  // Detailed single certificate form state
  const [title, setTitle] = useState("");
  const [certificateType, setCertificateType] = useState<string>(
    CERTIFICATE_TYPES[0]
  );
  const [issuer, setIssuer] = useState("");
  const [registrationNo, setRegistrationNo] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [singleUploading, setSingleUploading] = useState(false);
  const [creating, setCreating] = useState(false);

  // Edit & Preview modal state
  const [editing, setEditing] = useState<CompanyCertificateDTO | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editImageUploading, setEditImageUploading] = useState(false);
  const [previewCert, setPreviewCert] =
    useState<CompanyCertificateDTO | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function uploadCertificateFile(file: File): Promise<string> {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "certificates");
    const res = await authFetch("/api/admin/upload", {
      method: "POST",
      body: fd,
    });
    const json = (await res.json()) as {
      ok: boolean;
      url?: string;
      error?: string;
    };
    if (!res.ok || !json.ok || !json.url) {
      throw new Error(json.error || `Failed to upload ${file.name}`);
    }
    return json.url;
  }

  async function handleBulkFiles(e: ChangeEvent<HTMLInputElement>) {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    e.target.value = "";

    setErrorMsg(null);
    setStatusMsg(null);
    setBulkProgress({ current: 0, total: files.length });

    let createdCount = 0;
    try {
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i]!;
        setBulkProgress({ current: i + 1, total: files.length });
        const uploadedUrl = await uploadCertificateFile(file);
        const derivedTitle = filenameToTitle(file.name);
        const guessedType =
          derivedTitle.toLowerCase().includes("pan") ||
          derivedTitle.toLowerCase().includes("vat")
            ? "PAN / VAT Certificate"
            : derivedTitle.toLowerCase().includes("tax")
              ? "Tax Clearance"
              : derivedTitle.toLowerCase().includes("taan")
                ? "TAAN Membership"
                : derivedTitle.toLowerCase().includes("nma")
                  ? "NMA Affiliation"
                  : derivedTitle.toLowerCase().includes("ntb")
                    ? "NTB Tourism License"
                    : "Company Certificate";

        const res = await authFetch("/api/admin/company/certificates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: derivedTitle,
            certificateType: guessedType,
            imageUrl: uploadedUrl,
            isPublished: true,
          }),
        });
        const json = (await res.json()) as {
          ok: boolean;
          certificate?: CompanyCertificateDTO;
          error?: string;
        };
        if (!res.ok || !json.ok || !json.certificate) {
          throw new Error(json.error || `Unable to save ${file.name}`);
        }
        setCertificates((prev) => [...prev, json.certificate!]);
        createdCount += 1;
      }
      setStatusMsg(
        `Uploaded ${createdCount} certificate ${
          createdCount === 1 ? "image" : "images"
        } and published to the Company page.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Bulk certificate upload failed."
      );
    } finally {
      setBulkProgress(null);
    }
  }

  async function handleSingleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setErrorMsg(null);
    setSingleUploading(true);
    try {
      const url = await uploadCertificateFile(file);
      setImageUrl(url);
      if (!title.trim()) {
        setTitle(filenameToTitle(file.name));
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setSingleUploading(false);
    }
  }

  async function handleCreateSingle(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !imageUrl.trim()) {
      setErrorMsg("Please upload a certificate image and provide a title.");
      return;
    }

    setErrorMsg(null);
    setStatusMsg(null);
    setCreating(true);
    try {
      const res = await authFetch("/api/admin/company/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          certificateType,
          issuer: issuer.trim() || null,
          registrationNo: registrationNo.trim() || null,
          description: description.trim() || null,
          imageUrl: imageUrl.trim(),
          isPublished,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        certificate?: CompanyCertificateDTO;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.certificate) {
        throw new Error(json.error || "Unable to add certificate.");
      }

      setCertificates((prev) => [...prev, json.certificate!]);
      setTitle("");
      setIssuer("");
      setRegistrationNo("");
      setDescription("");
      setImageUrl("");
      setIsPublished(true);
      setStatusMsg(`Saved "${json.certificate.title}" to Company certificates.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to save.");
    } finally {
      setCreating(false);
    }
  }

  async function handleTogglePublished(cert: CompanyCertificateDTO) {
    setBusyId(cert.id);
    setErrorMsg(null);
    try {
      const res = await authFetch(
        `/api/admin/company/certificates/${cert.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isPublished: !cert.isPublished }),
        }
      );
      const json = (await res.json()) as {
        ok: boolean;
        certificate?: CompanyCertificateDTO;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.certificate) {
        throw new Error(json.error || "Unable to update visibility.");
      }
      setCertificates((prev) =>
        prev.map((c) => (c.id === cert.id ? json.certificate! : c))
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleReorder(index: number, direction: -1 | 1) {
    const swapIdx = index + direction;
    if (swapIdx < 0 || swapIdx >= certificates.length) return;
    const current = certificates[index]!;
    const target = certificates[swapIdx]!;

    setBusyId(current.id);
    setErrorMsg(null);
    try {
      const [resA, resB] = await Promise.all([
        authFetch(`/api/admin/company/certificates/${current.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sortOrder: target.sortOrder }),
        }),
        authFetch(`/api/admin/company/certificates/${target.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sortOrder: current.sortOrder }),
        }),
      ]);
      const [jsonA, jsonB] = (await Promise.all([
        resA.json(),
        resB.json(),
      ])) as Array<{
        ok: boolean;
        certificate?: CompanyCertificateDTO;
        error?: string;
      }>;

      if (!resA.ok || !jsonA.ok || !resB.ok || !jsonB.ok) {
        throw new Error("Unable to reorder certificates.");
      }

      setCertificates((prev) => {
        const next = prev.map((item) => {
          if (item.id === current.id && jsonA.certificate) return jsonA.certificate;
          if (item.id === target.id && jsonB.certificate) return jsonB.certificate;
          return item;
        });
        return next.sort((a, b) => a.sortOrder - b.sortOrder);
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Reorder failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setEditSaving(true);
    setErrorMsg(null);
    try {
      const res = await authFetch(
        `/api/admin/company/certificates/${editing.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: editing.title.trim(),
            certificateType: editing.certificateType,
            issuer: editing.issuer?.trim() || null,
            registrationNo: editing.registrationNo?.trim() || null,
            description: editing.description?.trim() || null,
            imageUrl: editing.imageUrl.trim(),
            isPublished: editing.isPublished,
          }),
        }
      );
      const json = (await res.json()) as {
        ok: boolean;
        certificate?: CompanyCertificateDTO;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.certificate) {
        throw new Error(json.error || "Unable to update certificate.");
      }
      setCertificates((prev) =>
        prev.map((c) => (c.id === editing.id ? json.certificate! : c))
      );
      setEditing(null);
      setStatusMsg(`Updated "${json.certificate.title}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setEditSaving(false);
    }
  }

  async function handleReplaceEditImage(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    e.target.value = "";
    setEditImageUploading(true);
    setErrorMsg(null);
    try {
      const url = await uploadCertificateFile(file);
      setEditing({ ...editing, imageUrl: url });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setEditImageUploading(false);
    }
  }

  async function handleDelete(cert: CompanyCertificateDTO) {
    setBusyId(cert.id);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await authFetch(
        `/api/admin/company/certificates/${cert.id}`,
        { method: "DELETE" }
      );
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Unable to delete certificate.");
      }
      setCertificates((prev) => prev.filter((c) => c.id !== cert.id));
      setStatusMsg(`Removed "${cert.title}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusyId(null);
    }
  }

  const publishedCount = certificates.filter((c) => c.isPublished).length;

  const contentBody = (
    <>
      <div className="space-y-6">
        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 flex items-center justify-between gap-3"
          >
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-rose-600 hover:text-rose-900 cursor-pointer"
              aria-label="Dismiss error"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {statusMsg && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2">
              <Check className="h-4 w-4 shrink-0" />
              {statusMsg}
            </span>
            <button
              type="button"
              onClick={() => setStatusMsg(null)}
              className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
              aria-label="Dismiss status"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Stats + Quick Multi-Upload Strip */}
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-lg bg-[#104b87]/10 px-2.5 py-1 text-[11px] font-semibold text-[#104b87]">
                <Upload className="h-3.5 w-3.5" />
                <span>Quick Multi-Certificate Upload</span>
              </div>
              <h2 className="font-heading text-lg font-bold text-slate-900">
                Upload One or Many Certificates at Once
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Select multiple PAN, VAT, Tax Clearance, NTB, TAAN, or NMA
                certificate images (JPG, PNG, WebP up to 5 MB each). Titles are
                auto-filled from filenames and can be edited anytime.
              </p>
            </div>

            <div className="space-y-3">
              <label
                className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
                  canWrite && !bulkProgress
                    ? "border-[#104b87]/35 bg-[#f8fafc] hover:border-[#104b87] hover:bg-blue-50/40 cursor-pointer"
                    : "border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed"
                }`}
              >
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={!canWrite || Boolean(bulkProgress)}
                  onChange={handleBulkFiles}
                  className="sr-only"
                />
                {bulkProgress ? (
                  <>
                    <Loader2 className="h-6 w-6 animate-spin text-[#104b87]" />
                    <span className="mt-2 text-xs font-semibold text-[#104b87]">
                      Uploading {bulkProgress.current} of {bulkProgress.total}…
                    </span>
                  </>
                ) : (
                  <>
                    <ImagePlus className="h-6 w-6 text-[#104b87]" />
                    <span className="mt-2 text-xs font-semibold text-slate-800">
                      Click to select certificate images
                    </span>
                    <span className="mt-0.5 text-[11px] text-slate-500">
                      No limit on number of certificates
                    </span>
                  </>
                )}
              </label>

              <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                <span>
                  Total uploaded:{" "}
                  <strong className="text-slate-900 tabular-nums">
                    {certificates.length}
                  </strong>
                </span>
                <span>
                  Visible on Company page:{" "}
                  <strong className="text-emerald-700 tabular-nums">
                    {publishedCount}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          {/* Detailed Single Certificate Form */}
          <form
            onSubmit={handleCreateSingle}
            className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-[#104b87]" />
                <h2 className="font-heading text-base font-bold text-slate-900">
                  Add Certificate With Full Details
                </h2>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  disabled={!canWrite}
                  className="rounded border-slate-300 text-[#104b87]"
                />
                <span>Publish immediately</span>
              </label>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">
                  Certificate Title *
                </span>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={!canWrite}
                  placeholder="e.g., PAN / VAT Registration Certificate"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#104b87] focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">
                  Certificate Category
                </span>
                <select
                  value={certificateType}
                  onChange={(e) => setCertificateType(e.target.value)}
                  disabled={!canWrite}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#104b87] focus:outline-none"
                >
                  {CERTIFICATE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">
                  Issuing Authority
                </span>
                <input
                  type="text"
                  value={issuer}
                  onChange={(e) => setIssuer(e.target.value)}
                  disabled={!canWrite}
                  placeholder="e.g., Inland Revenue Department, Nepal"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#104b87] focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">
                  PAN / Registration Number
                </span>
                <input
                  type="text"
                  value={registrationNo}
                  onChange={(e) => setRegistrationNo(e.target.value)}
                  disabled={!canWrite}
                  placeholder="e.g., PAN 604829104"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#104b87] focus:outline-none"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-slate-600">
                Short Note (optional)
              </span>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={!canWrite}
                placeholder="Official government-verified tax registration document."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#104b87] focus:outline-none"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-3">
                <label
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    canWrite && !singleUploading
                      ? "border-slate-300 bg-slate-50 text-slate-800 hover:border-[#104b87] hover:text-[#104b87] cursor-pointer"
                      : "border-slate-200 bg-slate-50 opacity-50 cursor-not-allowed"
                  }`}
                >
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={!canWrite || singleUploading}
                    onChange={handleSingleImageUpload}
                    className="sr-only"
                  />
                  {singleUploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {imageUrl ? "Replace Image" : "Upload Certificate Image *"}
                  </span>
                </label>

                {imageUrl && (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800">
                    <FileCheck2 className="h-3.5 w-3.5" />
                    <span>Image ready</span>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={!canWrite || creating || singleUploading || !imageUrl}
                className="inline-flex items-center gap-2 rounded-xl bg-[#104b87] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50 cursor-pointer"
              >
                {creating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                <span>Add Certificate</span>
              </button>
            </div>
          </form>
        </div>

        {/* Uploaded Certificates Management Grid */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-heading text-base font-bold text-slate-900">
                Uploaded Company Certificates ({certificates.length})
              </h2>
              <p className="text-xs text-slate-500">
                Order controls left-to-right display on the public Company page.
              </p>
            </div>
          </div>

          {certificates.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-10 text-center space-y-2">
              <Award className="mx-auto h-8 w-8 text-slate-400" />
              <p className="text-sm font-semibold text-slate-800">
                No certificates uploaded yet
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Use the Quick Multi-Certificate Upload box or form above to add
                your PAN certificate, registration papers, and official
                licenses.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {certificates.map((cert, idx) => {
                const isBusy = busyId === cert.id;
                return (
                  <article
                    key={cert.id}
                    className={`rounded-xl border overflow-hidden flex flex-col justify-between transition-colors ${
                      cert.isPublished
                        ? "border-slate-200 bg-white"
                        : "border-slate-200 bg-slate-50/70 opacity-80"
                    }`}
                  >
                    <div>
                      {/* Document Thumbnail Frame (uncropped object-contain) */}
                      <button
                        type="button"
                        onClick={() => setPreviewCert(cert)}
                        className="relative block aspect-[4/3] w-full bg-[#f1f5f9] border-b border-slate-200 p-3 cursor-pointer group focus:outline-none"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={cert.imageUrl}
                          alt={cert.title}
                          className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-[1.02]"
                        />
                        <span
                          className={`absolute top-2.5 left-2.5 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                            cert.isPublished
                              ? "bg-emerald-600 text-white"
                              : "bg-slate-700 text-white"
                          }`}
                        >
                          {cert.isPublished ? "Published" : "Hidden"}
                        </span>
                      </button>

                      <div className="p-3.5 space-y-1.5">
                        <span className="inline-block rounded bg-[#104b87]/10 px-2 py-0.5 text-[10px] font-semibold text-[#104b87]">
                          {cert.certificateType}
                        </span>
                        <h3 className="font-heading text-sm font-bold text-slate-900 leading-snug">
                          {cert.title}
                        </h3>
                        {(cert.issuer || cert.registrationNo) && (
                          <p className="text-[11px] text-slate-500 leading-snug">
                            {[cert.issuer, cert.registrationNo]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        )}
                        {cert.description && (
                          <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                            {cert.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-slate-100 px-3.5 py-2.5 flex items-center justify-between gap-2 bg-slate-50/60">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={!canWrite || isBusy || idx === 0}
                          onClick={() => handleReorder(idx, -1)}
                          title="Move earlier"
                          aria-label={`Move ${cert.title} earlier`}
                          className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-slate-400 disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={
                            !canWrite ||
                            isBusy ||
                            idx === certificates.length - 1
                          }
                          onClick={() => handleReorder(idx, 1)}
                          title="Move later"
                          aria-label={`Move ${cert.title} later`}
                          className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-slate-400 disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!canWrite || isBusy}
                          onClick={() => handleTogglePublished(cert)}
                          title={cert.isPublished ? "Hide" : "Publish"}
                          aria-label={
                            cert.isPublished
                              ? `Hide ${cert.title}`
                              : `Publish ${cert.title}`
                          }
                          className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-[#104b87] hover:text-[#104b87] disabled:opacity-40 cursor-pointer"
                        >
                          {cert.isPublished ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={!canWrite || isBusy}
                          onClick={() => setEditing({ ...cert })}
                          title="Edit certificate"
                          aria-label={`Edit ${cert.title}`}
                          className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-[#104b87] hover:text-[#104b87] disabled:opacity-40 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={!canWrite || isBusy}
                          onClick={() => handleDelete(cert)}
                          title="Delete certificate"
                          aria-label={`Delete ${cert.title}`}
                          className="grid h-7 w-7 place-items-center rounded-lg border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Edit Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-heading text-base font-bold text-slate-900">
                Edit Certificate
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Close edit modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">
                  Title *
                </span>
                <input
                  type="text"
                  required
                  value={editing.title}
                  onChange={(e) =>
                    setEditing({ ...editing, title: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#104b87] focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">
                  Category
                </span>
                <select
                  value={editing.certificateType}
                  onChange={(e) =>
                    setEditing({ ...editing, certificateType: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#104b87] focus:outline-none"
                >
                  {CERTIFICATE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                  {!CERTIFICATE_TYPES.includes(
                    editing.certificateType as (typeof CERTIFICATE_TYPES)[number]
                  ) && (
                    <option value={editing.certificateType}>
                      {editing.certificateType}
                    </option>
                  )}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">
                  Issuing Authority
                </span>
                <input
                  type="text"
                  value={editing.issuer ?? ""}
                  onChange={(e) =>
                    setEditing({ ...editing, issuer: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#104b87] focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">
                  PAN / Registration No.
                </span>
                <input
                  type="text"
                  value={editing.registrationNo ?? ""}
                  onChange={(e) =>
                    setEditing({ ...editing, registrationNo: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#104b87] focus:outline-none"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-slate-600">
                Short Note
              </span>
              <input
                type="text"
                value={editing.description ?? ""}
                onChange={(e) =>
                  setEditing({ ...editing, description: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#104b87] focus:outline-none"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#104b87] cursor-pointer">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={editImageUploading}
                  onChange={handleReplaceEditImage}
                  className="sr-only"
                />
                {editImageUploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ImagePlus className="h-3.5 w-3.5" />
                )}
                <span>Replace Image</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isPublished}
                  onChange={(e) =>
                    setEditing({ ...editing, isPublished: e.target.checked })
                  }
                  className="rounded border-slate-300 text-[#104b87]"
                />
                <span>Visible on Company page</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={editSaving || editImageUploading}
                className="inline-flex items-center gap-2 rounded-xl bg-[#104b87] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50 cursor-pointer"
              >
                {editSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Fullscreen Preview Modal */}
      {previewCert && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-sm"
          onClick={() => setPreviewCert(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewCert(null)}
            aria-label="Close certificate preview"
            className="absolute right-5 top-5 grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          <div
            className="max-w-4xl w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewCert.imageUrl}
              alt={previewCert.title}
              className="max-h-[82vh] w-auto max-w-full rounded-xl bg-white p-2 object-contain shadow-2xl"
            />
            <p className="text-xs sm:text-sm font-semibold text-white text-center">
              {previewCert.title}
              {previewCert.registrationNo
                ? ` · ${previewCert.registrationNo}`
                : ""}
            </p>
          </div>
        </div>
      )}
    </>
  );

  if (embedded) {
    return contentBody;
  }

  return (
    <AdminShell
      admin={admin}
      permissions={permissions}
      title="Company & Certificates"
      subtitle="Upload PAN certificates, company registration papers, tourism licenses, and accreditations displayed when visitors click Company."
      actions={
        <Link
          href="/about#certificates"
          target="_blank"
          className="inline-flex items-center gap-2 rounded-xl border border-[#104b87] bg-[#104b87] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 transition-opacity"
        >
          <span>View Live Company Page</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      }
    >
      {contentBody}
    </AdminShell>
  );
}
