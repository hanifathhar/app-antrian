import { NextResponse } from "next/server";
import { DomainError } from "@/core/errors";

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  requestId: string;
  timestamp: string;
}

export function successResponse<T>(data: T, status = 200, customRequestId?: string): NextResponse<ApiResponse<T>> {
  const requestId = customRequestId || crypto.randomUUID();
  return NextResponse.json(
    {
      success: true,
      data,
      requestId,
      timestamp: new Date().toISOString(),
    },
    { status }
  );
}

export function errorResponse(error: unknown, customRequestId?: string): NextResponse<ApiResponse<never>> {
  const requestId = customRequestId || crypto.randomUUID();

  if (error instanceof DomainError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
        requestId,
        timestamp: new Date().toISOString(),
      },
      { status: error.statusCode }
    );
  }

  // Generic / Unexpected internal error (jangan bocorkan stack trace/SQL)
  const isDev = process.env.NODE_ENV === "development";
  const message = isDev && error instanceof Error ? error.message : "Terjadi kesalahan pada sistem";

  console.error(`[API_ERROR] [${requestId}]`, error);

  return NextResponse.json(
    {
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message,
      },
      requestId,
      timestamp: new Date().toISOString(),
    },
    { status: 500 }
  );
}

