import { Suspense } from "react";
import prisma from "@/lib/prisma";
import { hasAdminPermission, requireAdmin } from "@/lib/auth/guards";
import { getBotConfigStatus } from "@/lib/trip-import/botConfig";
import { toBotImportJobDTO } from "@/lib/trip-import/botJobRunner";
import { isBotStudioUnlocked } from "@/lib/trip-import/botStudioAuth";
import AdminBotStudioClient from "@/components/admin/AdminBotStudioClient";
import BotStudioPasswordGate from "@/components/admin/BotStudioPasswordGate";

async function AdminBotGate() {
  const auth = await requireAdmin({ permission: "trips:read" });
  const unlocked = await isBotStudioUnlocked(auth.admin.id);

  const adminIdentity = {
    id: auth.admin.id,
    email: auth.admin.email,
    name: auth.admin.name,
    role: auth.admin.role,
  };

  if (!unlocked) {
    return (
      <BotStudioPasswordGate
        admin={adminIdentity}
        permissions={auth.permissions}
      />
    );
  }

  const canWriteTrips = hasAdminPermission(auth.admin.role, "trips:write");
  const canWriteJournal = hasAdminPermission(auth.admin.role, "journal:write");

  const [initialConfig, recentJobRows] = await Promise.all([
    getBotConfigStatus(),
    prisma.botImportJob
      .findMany({
        orderBy: [{ createdAt: "desc" }],
        take: 15,
      })
      .catch(() => []),
  ]);

  return (
    <AdminBotStudioClient
      admin={adminIdentity}
      permissions={auth.permissions}
      canWriteTrips={canWriteTrips}
      canWriteJournal={canWriteJournal}
      initialConfig={initialConfig}
      initialJobs={recentJobRows.map(toBotImportJobDTO)}
    />
  );
}

export default function AdminBotPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center font-mono text-sm text-[#f05e25]">
          Loading Kushal bot V5...
        </div>
      }
    >
      <AdminBotGate />
    </Suspense>
  );
}
