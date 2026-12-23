import { Kepala } from "./kepala";
import { TautanTombol } from "./tombol";

function LinkMati({ judul, isi }: { judul: string; isi: string }) {
  return (
    <main className="mx-auto flex w-full max-w-[36rem] flex-1 flex-col px-sisi">
      <Kepala judul={judul} kembaliKe="/" />
      <p className="mb-6 text-sekunder">{isi}</p>
      <TautanTombol href="/">Ke beranda</TautanTombol>
    </main>
  );
}

export function TanpaTagihan() {
  return (
    <LinkMati
      judul="Tagihan tidak ditemukan"
      isi="Linknya kurang lengkap, sudah diganti, atau tagihannya sudah dihapus. Minta link terbaru ke yang bayarin."
    />
  );
}

export function TanpaTongkrongan() {
  return (
    <LinkMati
      judul="Tongkrongan tidak ditemukan"
      isi="Linknya kurang lengkap atau sudah diganti. Minta link baru ke teman yang pernah bayarin."
    />
  );
}
