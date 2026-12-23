const angka = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

/** Batas ketikan supaya nominal tetap jauh di dalam integer yang aman. */
const DIGIT_MAKSIMAL = 10;

export function formatRupiah(nominal: number): string {
  return `${nominal < 0 ? "-" : ""}Rp${angka.format(Math.abs(nominal))}`;
}

export function formatRibuan(nominal: number): string {
  return angka.format(nominal);
}

/** Mengambil angka dari ketikan pengguna. `null` kalau belum ada angka. */
export function bacaRupiah(teks: string): number | null {
  const digit = teks.replace(/\D/g, "").slice(0, DIGIT_MAKSIMAL);
  return digit === "" ? null : Number(digit);
}
