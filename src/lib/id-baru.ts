/** UUID v4. `crypto.randomUUID` tidak ada saat dibuka lewat HTTP di jaringan lokal. */
export function idBaru(): string {
  const bita = crypto.getRandomValues(new Uint8Array(16));
  bita[6] = (bita[6] & 0x0f) | 0x40;
  bita[8] = (bita[8] & 0x3f) | 0x80;
  const heks = Array.from(bita, (b) => b.toString(16).padStart(2, "0")).join("");
  return heks.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}
