"use server";

import { cookies } from "next/headers";
import { COOKIE_KELOLA, setelanCookie } from "@/lib/server/cookie";
import { buatTagihan } from "@/lib/server/tagihan-db";
import { skemaTagihanBaru } from "@/lib/server/validasi";

/** Hasilnya token link teman, atau `null` kalau gagal disimpan. */
export async function buat(isi: unknown): Promise<string | null> {
  const baru = skemaTagihanBaru.safeParse(isi);
  if (!baru.success) return null;
  try {
    const { token, kelola } = await buatTagihan(baru.data);
    (await cookies()).set(COOKIE_KELOLA, kelola, setelanCookie(token));
    return token;
  } catch (e) {
    console.error(e);
    return null;
  }
}
