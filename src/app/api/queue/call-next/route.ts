import { NextRequest } from "next/server";
import { queueService } from "@/core/services/queue-service";
import { successResponse, errorResponse } from "@/lib/api-response";
import { getSession } from "@/lib/auth";
import { z } from "zod";

const callNextSchema = z.object({
  counterCode: z.string().min(1, "Nomor loket wajib diisi"),
  type: z.string().default("Loket"),
  idempotencyKey: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();

  try {
    const body = await req.json().catch(() => ({}));
    const validated = callNextSchema.parse(body);

    const session = await getSession(req);
    const actorUserId = session?.userId;

    const result = await queueService.callNext(
      validated.counterCode,
      validated.type,
      actorUserId,
      requestId,
      validated.idempotencyKey
    );

    return successResponse(result, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

