import { Kepala } from "./kepala";
import { TautanTombol } from "./tombol";

export function TanpaTagihan() {
  return (
    <main className="mx-auto flex w-full max-w-[36rem] flex-1 flex-col px-sisi">
      <Kepala judul="Belum ada tagihan" kembaliKe="/" />
      <p className="mb-6 text-sekunder">
        Mulai dari nama yang bayarin dan totalnya.
      </p>
      <TautanTombol href="/buat">Buat tagihan</TautanTombol>
    </main>
  );
}
