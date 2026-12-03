import { NextRequest } from "next/server";
import { adminService } from "@/core/services/admin-service";
import { successResponse, errorResponse } from "@/lib/api-response";
import { z } from "zod";

const createCounterSchema = z.object({
  counterCode: z.string().min(1, "Kode loket wajib diisi"),
  counterName: z.string().min(2, "Nama loket wajib diisi"),
  queueType: z.string().default("Loket"),
  displayOrder: z.number().int().default(1),
});

export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();
  try {
    const counters = await adminService.getCounters();
    return successResponse(counters, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();
  try {
    const body = await req.json().catch(() => ({}));
    const validated = createCounterSchema.parse(body);

    const counter = await adminService.createCounter(validated);
    return successResponse(counter, 201, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

