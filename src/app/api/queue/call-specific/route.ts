import { NextRequest } from "next/server";
import { queueService } from "@/core/services/queue-service";
import { successResponse, errorResponse } from "@/lib/api-response";
import { getSession } from "@/lib/auth";
import { z } from "zod";

const callSpecificSchema = z.object({
  kd: z.number().int().positive("ID antrian (kd) harus angka positif"),
  counterCode: z.string().min(1, "Nomor loket wajib diisi"),
});

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();

  try {
    const body = await req.json().catch(() => ({}));
    const validated = callSpecificSchema.parse(body);

    const session = await getSession(req);
    const actorUserId = session?.userId;

    const result = await queueService.callSpecific(
      validated.kd,
      validated.counterCode,
      actorUserId,
      requestId
    );

    return successResponse(result, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

