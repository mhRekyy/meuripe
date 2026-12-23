/**
 * Mengambil token kelola dari bagian "#" alamat, lalu langsung menghapusnya dari
 * alamat dan riwayat browser. Hanya dipakai layar aktivasi. Tokennya cukup di
 * memori dan tidak boleh disimpan atau dicatat.
 */
export function ambilKelola(
  lokasi: Pick<Location, "hash" | "pathname">,
  riwayat: Pick<History, "replaceState">,
): string | null {
  if (!lokasi.hash) return null;
  const token = lokasi.hash.slice(1);
  riwayat.replaceState(null, "", lokasi.pathname);
  return /^kelola_[A-Za-z0-9_-]{32}$/.test(token) ? token : null;
}

/**
 * Menyalin link lengkap untuk dibuka di browser lain, misalnya kalau WhatsApp
 * membukanya di browser bawaannya sendiri. Hanya atas tap pengguna.
 */
export async function salinKelola(
  asal: string,
  kelola: string,
  papan: Pick<Clipboard, "writeText"> | undefined,
): Promise<boolean> {
  try {
    if (!papan) return false;
    await papan.writeText(`${asal}/kelola#${kelola}`);
    return true;
  } catch {
    return false;
  }
}
