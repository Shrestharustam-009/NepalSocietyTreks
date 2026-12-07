import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/guards";
import AdminBlogEditorClient from "@/components/admin/AdminBlogEditorClient";

async function AdminBlogNewGate() {
  const auth = await requireAdmin({ permission: "trips:write" });

  return (
    <AdminBlogEditorClient
      admin={{
        id: auth.admin.id,
        email: auth.admin.email,
        name: auth.admin.name,
        role: auth.admin.role,
      }}
      permissions={auth.permissions}
      canWrite={true}
      initialPost={null}
    />
  );
}

export default function AdminBlogNewPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] font-sans text-sm font-medium text-[#104b87]">
          Loading blog editor...
        </div>
      }
    >
      <AdminBlogNewGate />
    </Suspense>
  );
}
