// Zona waktu ditetapkan supaya server dan browser menulis tanggal yang sama.
const tanggal = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

/** Dengan jam, karena sehari bisa ada dua tagihan. */
export function formatTanggal(iso: string): string {
  return tanggal.format(new Date(iso));
}
