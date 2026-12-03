import { describe, it, expect } from "vitest";
import {
  DomainError,
  QueueNotFoundError,
  InvalidStatusTransitionError,
  QueueAlreadyProcessedError,
  ConcurrentUpdateError,
  SimrsUnavailableError,
} from "@/core/errors";
import { hashPassword, verifyPassword, createSessionToken, verifySessionToken } from "@/lib/auth";
import { Role } from "@prisma/client";

describe("Foundation Unit Tests", () => {
  describe("Domain Errors", () => {
    it("should instantiate DomainError with proper properties", () => {
      const err = new DomainError("Test error", "VALIDATION_ERROR", 422);
      expect(err.message).toBe("Test error");
      expect(err.code).toBe("VALIDATION_ERROR");
      expect(err.statusCode).toBe(422);
    });

    it("should correctly instantiate specific domain errors", () => {
      const notFound = new QueueNotFoundError();
      expect(notFound.code).toBe("QUEUE_NOT_FOUND");
      expect(notFound.statusCode).toBe(404);

      const invalidTransition = new InvalidStatusTransitionError();
      expect(invalidTransition.code).toBe("INVALID_STATUS_TRANSITION");
      expect(invalidTransition.statusCode).toBe(400);

      const processed = new QueueAlreadyProcessedError();
      expect(processed.code).toBe("QUEUE_ALREADY_PROCESSED");
      expect(processed.statusCode).toBe(409);

      const concurrent = new ConcurrentUpdateError();
      expect(concurrent.code).toBe("CONCURRENT_UPDATE");
      expect(concurrent.statusCode).toBe(409);

      const simrsDown = new SimrsUnavailableError();
      expect(simrsDown.code).toBe("SIMRS_UNAVAILABLE");
      expect(simrsDown.statusCode).toBe(503);
    });
  });

  describe("Authentication & Cryptography", () => {
    it("should hash and verify passwords correctly", async () => {
      const plain = "Password123!";
      const hash = await hashPassword(plain);

      expect(hash).not.toBe(plain);
      expect(await verifyPassword(plain, hash)).toBe(true);
      expect(await verifyPassword("WrongPassword", hash)).toBe(false);
    });

    it("should generate and verify JWT session tokens", async () => {
      const payload = {
        userId: "user-123",
        username: "operator1",
        fullName: "Petugas Loket 1",
        role: Role.OPERATOR,
        counterCode: "1",
      };

      const token = await createSessionToken(payload);
      expect(typeof token).toBe("string");

      const verified = await verifySessionToken(token);
      expect(verified).not.toBeNull();
      expect(verified?.userId).toBe(payload.userId);
      expect(verified?.username).toBe(payload.username);
      expect(verified?.role).toBe(Role.OPERATOR);
    });

    it("should reject tampered or invalid JWT tokens", async () => {
      const invalid = await verifySessionToken("invalid.token.here");
      expect(invalid).toBeNull();
    });
  });
});

