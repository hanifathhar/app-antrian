import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/infrastructure/db/prisma";
import { verifyPassword, createSessionToken } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-response";
import { z } from "zod";

const loginSchema = z.object({
  username: z.string().min(1, "Username wajib diisi"),
  password: z.string().min(1, "Password wajib diisi"),
});

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();

  try {
    const body = await req.json().catch(() => ({}));
    const { username, password } = loginSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { username },
      include: {
        assignments: {
          where: { isActive: true },
          include: { counter: true },
          take: 1,
        },
      },
    });

    if (!user || !user.isActive) {
      return errorResponse(
        new Error("Username atau password salah atau akun dinonaktifkan"),
        requestId
      );
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return errorResponse(new Error("Username atau password salah"), requestId);
    }

    const activeAssignment = user.assignments[0];
    const sessionPayload = {
      userId: user.id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
      counterId: activeAssignment?.counterId,
      counterCode: activeAssignment?.counter?.counterCode || "1",
    };

    const token = await createSessionToken(sessionPayload);

    const response = successResponse(
      {
        user: {
          id: user.id,
          username: user.username,
          fullName: user.fullName,
          role: user.role,
          counterCode: sessionPayload.counterCode,
        },
      },
      200,
      requestId
    );

    // Set secure cookie
    response.cookies.set("queue_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24, // 24 jam
      path: "/",
    });

    return response;
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

