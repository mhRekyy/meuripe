"use client";

// Mengingat link teman terakhir di browser ini. Link kelola tidak disimpan di sini.
import { useSyncExternalStore } from "react";

const KUNCI = "meuripe:terakhir";

export function ingatTerakhir(token: string | null): void {
  try {
    if (token) localStorage.setItem(KUNCI, token);
    else localStorage.removeItem(KUNCI);
  } catch {
    // Penyimpanan diblokir: hanya tautan di beranda yang tidak muncul.
  }
}

function baca(): string | null {
  try {
    const token = localStorage.getItem(KUNCI);
    return token && /^[A-Za-z0-9_-]{32}$/.test(token) ? token : null;
  } catch {
    return null;
  }
}

export function useTerakhir(): string | null {
  return useSyncExternalStore(() => () => {}, baca, () => null);
}
