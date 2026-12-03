import { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-response";
import { UnauthorizedError } from "@/core/errors";

export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();

  try {
    const session = await getSession(req);
    if (!session) {
      throw new UnauthorizedError("Belum login");
    }

    return successResponse({ user: session }, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

