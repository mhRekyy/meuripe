import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** 24 byte acak (192 bit), ditulis sebagai 32 huruf yang aman untuk URL. */
export function buatToken(): string {
  return randomBytes(24).toString("base64url");
}

export function tokenValid(token: unknown): token is string {
  return typeof token === "string" && /^[A-Za-z0-9_-]{32}$/.test(token);
}

/** Bentuknya sengaja beda dari token lain, jadi tidak bisa tertukar di pesan. */
export function buatKelola(): string {
  return `kelola_${buatToken()}`;
}

export function kelolaValid(token: unknown): token is string {
  return typeof token === "string" && /^kelola_[A-Za-z0-9_-]{32}$/.test(token);
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
