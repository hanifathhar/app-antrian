import { NextRequest } from "next/server";
import { adminService } from "@/core/services/admin-service";
import { successResponse, errorResponse } from "@/lib/api-response";
import { z } from "zod";

const createDeviceSchema = z.object({
  deviceCode: z.string().min(2, "Kode perangkat wajib diisi"),
  displayName: z.string().min(2, "Nama perangkat wajib diisi"),
  counterScope: z.string().default("*"),
});

export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();
  try {
    const devices = await adminService.getDisplayDevices();
    return successResponse(devices, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();
  try {
    const body = await req.json().catch(() => ({}));
    const validated = createDeviceSchema.parse(body);

    const device = await adminService.createDisplayDevice(validated);
    return successResponse(device, 201, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

