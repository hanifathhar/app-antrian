import { NextRequest } from "next/server";
import { queueService } from "@/core/services/queue-service";
import { successResponse, errorResponse } from "@/lib/api-response";
import { getSession } from "@/lib/auth";
import { z } from "zod";

const completeSchema = z.object({
  counterCode: z.string().min(1, "Nomor loket wajib diisi"),
});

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

    const body = await req.json().catch(() => ({}));
    const validated = completeSchema.parse(body);

    const session = await getSession(req);
    const actorUserId = session?.userId;

    await queueService.complete(kd, validated.counterCode, actorUserId, requestId);
    return successResponse({ completed: true, kd }, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

