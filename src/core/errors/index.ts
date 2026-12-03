export type ErrorCode =
  | "QUEUE_NOT_FOUND"
  | "INVALID_STATUS_TRANSITION"
  | "QUEUE_ALREADY_PROCESSED"
  | "COUNTER_FORBIDDEN"
  | "CONCURRENT_UPDATE"
  | "SIMRS_UNAVAILABLE"
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "INTERNAL_SERVER_ERROR";

export class DomainError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly details?: unknown;

  constructor(message: string, code: ErrorCode = "INTERNAL_SERVER_ERROR", statusCode = 400, details?: unknown) {
    super(message);
    this.name = "DomainError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class QueueNotFoundError extends DomainError {
  constructor(message = "Antrian tidak ditemukan atau tidak tersedia") {
    super(message, "QUEUE_NOT_FOUND", 404);
  }
}

export class InvalidStatusTransitionError extends DomainError {
  constructor(message = "Transisi status antrian tidak valid") {
    super(message, "INVALID_STATUS_TRANSITION", 400);
  }
}

export class QueueAlreadyProcessedError extends DomainError {
  constructor(message = "Antrian sudah diproses atau telah selesai") {
    super(message, "QUEUE_ALREADY_PROCESSED", 409);
  }
}

export class ConcurrentUpdateError extends DomainError {
  constructor(message = "Terjadi konflik pemanggilan bersamaan. Silakan coba kembali.") {
    super(message, "CONCURRENT_UPDATE", 409);
  }
}

export class SimrsUnavailableError extends DomainError {
  constructor(message = "Koneksi ke sistem database SIMRS tidak tersedia") {
    super(message, "SIMRS_UNAVAILABLE", 503);
  }
}

export class ValidationError extends DomainError {
  constructor(message = "Validasi data gagal", details?: unknown) {
    super(message, "VALIDATION_ERROR", 422, details);
  }
}

export class UnauthorizedError extends DomainError {
  constructor(message = "Autentikasi diperlukan untuk mengakses layanan ini") {
    super(message, "UNAUTHORIZED", 401);
  }
}

export class ForbiddenError extends DomainError {
  constructor(message = "Anda tidak memiliki hak akses untuk tindakan ini") {
    super(message, "FORBIDDEN", 403);
  }
}

