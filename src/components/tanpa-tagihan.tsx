import { Kepala } from "./kepala";
import { TautanTombol } from "./tombol";

export function TanpaTagihan() {
  return (
    <main className="mx-auto flex w-full max-w-[36rem] flex-1 flex-col px-sisi">
      <Kepala judul="Tagihan tidak ditemukan" kembaliKe="/" />
      <p className="mb-6 text-sekunder">
        Linknya kurang lengkap atau tagihannya sudah dihapus.
      </p>
      <TautanTombol href="/buat">Buat tagihan</TautanTombol>
    </main>
  );
}
