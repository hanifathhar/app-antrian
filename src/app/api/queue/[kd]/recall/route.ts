import { NextRequest } from "next/server";
import { queueService } from "@/core/services/queue-service";
import { successResponse, errorResponse } from "@/lib/api-response";
import { getSession } from "@/lib/auth";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ kd: string }> }
) {
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();

  try {
    const { kd: kdParam } = await params;
    const kd = parseInt(kdParam, 10);
    if (isNaN(kd) || kd <= 0) {
      return errorResponse(new Error("ID antrian tidak valid"), requestId);
    }

    const session = await getSession(req);
    const actorUserId = session?.userId;

    const result = await queueService.recall(kd, actorUserId, requestId);
    return successResponse(result, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

