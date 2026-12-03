import { NextRequest } from "next/server";
import { prisma } from "@/infrastructure/db/prisma";
import { checkSimrsConnection } from "@/infrastructure/db/simrs-mysql";
import { successResponse, errorResponse } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();

  try {
    // 1. Cek database Queue SIMRS internal (Prisma)
    let prismaOk = false;
    let prismaLatencyMs = 0;
    try {
      const pStart = Date.now();
      await prisma.$queryRaw`SELECT 1`;
      prismaLatencyMs = Date.now() - pStart;
      prismaOk = true;
    } catch (e) {
      console.error("[HEALTH] Prisma DB check failed:", e);
    }

    // 2. Cek database SIMRS Legacy (mysql2)
    const simrsCheck = await checkSimrsConnection();

    const isHealthy = prismaOk && simrsCheck.ok;

    return successResponse(
      {
        status: isHealthy ? "HEALTHY" : "DEGRADED",
        version: "1.1.0",
        uptimeSeconds: Math.floor(process.uptime()),
        dependencies: {
          queueSimrsDb: {
            status: prismaOk ? "UP" : "DOWN",
            latencyMs: prismaLatencyMs,
          },
          simrsDb: {
            status: simrsCheck.ok ? "UP" : "DOWN",
            latencyMs: simrsCheck.latencyMs,
            message: simrsCheck.message,
          },
        },
      },
      isHealthy ? 200 : 503,
      requestId
    );
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

