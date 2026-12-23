// Satu-satunya tempat service key dipakai. "server-only" membuat build gagal
// kalau berkas ini terbawa ke browser.
import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let klien: SupabaseClient | undefined;

export function database(): SupabaseClient {
  if (klien) return klien;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const kunci = process.env.SUPABASE_SECRET_KEY;
  if (!url || !kunci) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SECRET_KEY belum diisi. Lihat .env.example.",
    );
  }
  klien = createClient(url, kunci, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return klien;
}
