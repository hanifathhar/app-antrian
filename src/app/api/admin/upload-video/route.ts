import { NextRequest } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { successResponse, errorResponse } from "@/lib/api-response";
import { ValidationError } from "@/core/errors";
import { adminService } from "@/core/services/admin-service";

export const dynamic = "force-dynamic";

// Maksimal ukuran upload video: 200 MB
const MAX_FILE_SIZE = 200 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".mp4", ".webm", ".ogg", ".mov", ".mkv"];

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();

  try {
    const formData = await req.formData();
    const file = formData.get("video") as File | null;

    if (!file) {
      return errorResponse(new ValidationError("Berkas video tidak ditemukan dalam permintaan"), requestId);
    }

    if (file.size > MAX_FILE_SIZE) {
      return errorResponse(new ValidationError("Ukuran berkas video terlalu besar (maksimal 200 MB)"), requestId);
    }

    const ext = path.extname(file.name).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return errorResponse(
        new ValidationError(`Format berkas "${ext}" tidak didukung. Harap gunakan MP4, WebM, atau OGG.`),
        requestId
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Pastikan direktori public/uploads/videos ada
    const uploadDir = path.join(process.cwd(), "public", "uploads", "videos");
    await mkdir(uploadDir, { recursive: true });

    // Generate nama berkas unik
    const cleanFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const uniqueFileName = `video_${Date.now()}_${cleanFileName}`;
    const filePath = path.join(uploadDir, uniqueFileName);

    await writeFile(filePath, buffer);

    const publicUrl = `/uploads/videos/${uniqueFileName}`;

    // Simpan ke pengaturan aplikasi
    await adminService.updateSetting("videoUrl", publicUrl, "Video unggahan lokal layar TV");
    await adminService.updateSetting("videoType", "UPLOAD", "Tipe pemutar video (UPLOAD/LINK)");

    return successResponse(
      {
        url: publicUrl,
        fileName: uniqueFileName,
        size: file.size,
        message: "Video berhasil diunggah dan diterapkan ke Layar TV.",
      },
      200,
      requestId
    );
  } catch (err) {
    console.error("[UPLOAD_VIDEO_ERROR]", err);
    return errorResponse(err, requestId);
  }
}

