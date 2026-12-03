import { NextRequest } from "next/server";
import { queueService } from "@/core/services/queue-service";
import { successResponse, errorResponse } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();

  try {
    const { searchParams } = new URL(req.url);
    const counterCode = searchParams.get("counterCode") || "1";
    const type = searchParams.get("type") || "ALL";
    const date = searchParams.get("date") || undefined;

    const summary = await queueService.getSummary(counterCode, type, date);
    return successResponse(summary, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

