"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Award, FileText } from "lucide-react";
import AdminShell, { type AdminIdentityDTO } from "@/components/admin/AdminShell";
import AdminCompanyCertificatesClient from "@/components/admin/AdminCompanyCertificatesClient";
import AdminCompanyPagesClient from "@/components/admin/AdminCompanyPagesClient";
import type { CompanyCertificateDTO, CompanyPageDTO } from "@/lib/types";

export default function AdminCompanyHubClient({
  admin,
  permissions,
  canWrite,
  initialPages,
  initialCertificates,
}: {
  admin: AdminIdentityDTO;
  permissions: readonly string[];
  canWrite: boolean;
  initialPages: CompanyPageDTO[];
  initialCertificates: CompanyCertificateDTO[];
}) {
  const [activeTab, setActiveTab] = useState<"pages" | "certificates">("pages");

  return (
    <AdminShell
      admin={admin}
      permissions={permissions}
      title="Company & Legal Documents"
      subtitle="Control the Company header dropdown items, edit every company page's text & cards, and manage Legal Documents certificates."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/company/about-us"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-[#104b87] hover:text-[#104b87] transition-colors"
          >
            <span>View Company Pages</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/company/legal-documents"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#104b87] bg-[#104b87] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-95 transition-opacity"
          >
            <span>View Legal Documents</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      }
    >
      {/* Top Tab Bar */}
      <div className="inline-flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xs">
        <button
          type="button"
          onClick={() => setActiveTab("pages")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "pages"
              ? "bg-[#104b87] text-white shadow-2xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <FileText className="h-4 w-4" />
          <span>Company Pages &amp; Header Nav ({initialPages.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("certificates")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "certificates"
              ? "bg-[#104b87] text-white shadow-2xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Award className="h-4 w-4" />
          <span>
            Legal Documents &amp; Certificates ({initialCertificates.length})
          </span>
        </button>
      </div>

      {activeTab === "pages" ? (
        <AdminCompanyPagesClient
          canWrite={canWrite}
          initialPages={initialPages}
          onOpenCertificatesTab={() => setActiveTab("certificates")}
        />
      ) : (
        <AdminCompanyCertificatesClient
          admin={admin}
          permissions={permissions}
          canWrite={canWrite}
          initialCertificates={initialCertificates}
          embedded={true}
        />
      )}
    </AdminShell>
  );
}
