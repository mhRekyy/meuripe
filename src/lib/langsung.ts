import type { Toko } from "./toko-tagihan";

const JEDA_CADANGAN_MS = 30_000;
// Sambungan pertama ke Realtime bisa melewatkan perubahan di detik awalnya.
const JEDA_SUSULAN_MS = 2_000;

/**
 * Menerima sinyal perubahan dari Supabase Realtime. Sinyalnya hanya nomor versi;
 * isi tagihan selalu diambil lewat server memakai token.
 */
export function sambungkan(
  kanal: string,
  toko: Pick<Toko, "muat" | "sinyal">,
): () => void {
  let berhenti = false;
  let putuskan = () => {};
  let susulan: ReturnType<typeof setTimeout> | undefined;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const kunci = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (url && kunci) {
    void import("@supabase/supabase-js")
      .then(({ createClient }) => {
        if (berhenti) return;
        const klien = createClient(url, kunci, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        klien
          .channel(`tongkrongan:${kanal}`)
          .on("broadcast", { event: "berubah" }, ({ payload }) => {
            const versi: unknown = payload?.versi;
            if (typeof versi === "number") toko.sinyal(versi);
          })
          // Setelah tersambung (lagi), ambil yang mungkin terlewat.
          .subscribe((status) => {
            if (status !== "SUBSCRIBED" || berhenti) return;
            toko.muat();
            clearTimeout(susulan);
            susulan = setTimeout(toko.muat, JEDA_SUSULAN_MS);
          });
        putuskan = () => void klien.removeAllChannels();
      })
      .catch(() => {
        // Tanpa Realtime, pengecekan berkala di bawah tetap berjalan.
      });
  }

  const cek = () => {
    if (document.visibilityState === "visible") toko.muat();
  };
  const berkala = setInterval(cek, JEDA_CADANGAN_MS);
  document.addEventListener("visibilitychange", cek);
  window.addEventListener("online", cek);

  return () => {
    berhenti = true;
    putuskan();
    clearInterval(berkala);
    clearTimeout(susulan);
    document.removeEventListener("visibilitychange", cek);
    window.removeEventListener("online", cek);
  };
}
