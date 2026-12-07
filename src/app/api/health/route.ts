import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      {
        ok: true,
        status: "healthy",
        database: "connected",
        timestamp: new Date().toISOString(),
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("Healthcheck DB probe failed:", err);
    return NextResponse.json(
      {
        ok: false,
        status: "unhealthy",
        database: "error",
        timestamp: new Date().toISOString(),
      },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }
}
