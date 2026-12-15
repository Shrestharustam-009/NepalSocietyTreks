import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth/guards";
import {
  cancelBotImportJob,
  cleanupJobTempSource,
  toBotImportJobDTO,
} from "@/lib/trip-import/botJobRunner";
import { requireBotStudioUnlockedApi } from "@/lib/trip-import/botStudioAuth";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request, { permission: "trips:read" });
  if (!auth.ok) return auth.response;
  const locked = await requireBotStudioUnlockedApi(auth.admin.id);
  if (locked) return locked;

  const { id } = await context.params;
  const row = await prisma.botImportJob.findUnique({ where: { id } });
  if (!row) {
    return NextResponse.json(
      { ok: false, error: "Import job not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, job: toBotImportJobDTO(row) });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request, { permission: "trips:write" });
  if (!auth.ok) return auth.response;
  const locked = await requireBotStudioUnlockedApi(auth.admin.id);
  if (locked) return locked;

  const { id } = await context.params;
  const body = (await request.json().catch(() => ({}))) as { action?: string };

  if (body.action === "cancel") {
    const cancelled = await cancelBotImportJob(id);
    if (!cancelled) {
      return NextResponse.json(
        { ok: false, error: "Import job not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true, job: cancelled });
  }

  return NextResponse.json(
    { ok: false, error: "Unsupported job action." },
    { status: 400 }
  );
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request, { permission: "trips:write" });
  if (!auth.ok) return auth.response;
  const locked = await requireBotStudioUnlockedApi(auth.admin.id);
  if (locked) return locked;

  const { id } = await context.params;
  await prisma.botImportJob.deleteMany({ where: { id } });
  await cleanupJobTempSource(id);
  return NextResponse.json({ ok: true });
}
