import { NextRequest, NextResponse } from "next/server";
import { adminService } from "@/core/services/admin-service";
import { successResponse, errorResponse } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();

  try {
    const { searchParams } = new URL(req.url);
    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];

    const startDate = searchParams.get("startDate") || todayStr;
    const endDate = searchParams.get("endDate") || todayStr;
    const format = searchParams.get("format") || "json";

    const report = await adminService.getOperationalReport(startDate, endDate);

    if (format === "csv") {
      // Format sebagai CSV string
      const headers = [
        "ID Event",
        "Waktu",
        "Tipe Event",
        "No Antrian",
        "Tipe",
        "Loket",
        "Operator",
      ];
      const rows = report.events.map((e) => [
        `"${e.id}"`,
        `"${e.occurredAt.toISOString()}"`,
        `"${e.eventType}"`,
        `"${e.queueNumberSnapshot}"`,
        `"${e.queueTypeSnapshot}"`,
        `"${e.counterSnapshot}"`,
        `"${e.actorUser?.fullName || "-"}"`,
      ]);

      const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

      return new NextResponse(csvContent, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="laporan-antrian-${startDate}-${endDate}.csv"`,
        },
      });
    }

    return successResponse(report, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

