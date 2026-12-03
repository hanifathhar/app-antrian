import { NextRequest } from "next/server";
import { adminService } from "@/core/services/admin-service";
import { successResponse, errorResponse } from "@/lib/api-response";
import { z } from "zod";
import { Role } from "@prisma/client";

const createUserSchema = z.object({
  username: z.string().min(3, "Username minimal 3 karakter"),
  password: z.string().min(6, "Password minimal 6 karakter"),
  fullName: z.string().min(2, "Nama lengkap wajib diisi"),
  role: z.nativeEnum(Role).default(Role.OPERATOR),
});

export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();
  try {
    const users = await adminService.getUsers();
    return successResponse(users, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();
  try {
    const body = await req.json().catch(() => ({}));
    const validated = createUserSchema.parse(body);

    const user = await adminService.createUser(validated);
    return successResponse(user, 201, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

