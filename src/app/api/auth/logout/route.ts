import { NextRequest } from "next/server";
import { successResponse } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();

  const response = successResponse({ message: "Logout berhasil" }, 200, requestId);
  response.cookies.set("queue_session", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });

  return response;
}

