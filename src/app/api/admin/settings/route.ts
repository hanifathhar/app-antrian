import { NextRequest } from "next/server";
import { adminService } from "@/core/services/admin-service";
import { successResponse, errorResponse } from "@/lib/api-response";
import { z } from "zod";

const updateSettingsSchema = z.record(z.string());

export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();
  try {
    const settings = await adminService.getSettings();
    return successResponse(settings, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();
  try {
    const body = await req.json().catch(() => ({}));
    const validated = updateSettingsSchema.parse(body);

    for (const [key, val] of Object.entries(validated)) {
      await adminService.updateSetting(key, val);
    }

    const updated = await adminService.getSettings();
    return successResponse(updated, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

