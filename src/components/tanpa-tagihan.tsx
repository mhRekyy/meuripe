import { Kepala } from "./kepala";
import { TautanTombol } from "./tombol";

export function TanpaTagihan({
  judul = "Tagihan tidak ditemukan",
}: {
  judul?: string;
}) {
  return (
    <main className="mx-auto flex w-full max-w-[36rem] flex-1 flex-col px-sisi">
      <Kepala judul={judul} kembaliKe="/" />
      <p className="mb-6 text-sekunder">
        Linknya kurang lengkap atau isinya sudah dihapus.
      </p>
      <TautanTombol href="/buat">Buat tagihan</TautanTombol>
    </main>
  );
}
