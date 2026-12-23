import type { Metadata } from "next";
import { Suspense } from "react";
import { FormTagihan } from "@/app/buat/form-tagihan";
import { Kepala } from "@/components/kepala";
import { LayarMemuat } from "@/components/layar-memuat";
import { TanpaTagihan } from "@/components/tanpa-tagihan";
import { bacaHalaman } from "../baca";

export const metadata: Metadata = {
  title: "Buat tagihan | Meuripé",
  robots: { index: false, follow: false },
};

export default function BuatDiTongkrongan({
  params,
}: PageProps<"/g/[token]/buat">) {
  return (
    <Suspense fallback={<LayarMemuat />}>
      <Isi params={params} />
    </Suspense>
  );
}

async function Isi({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const potret = await bacaHalaman(token);
  if (!potret) return <TanpaTagihan judul="Tongkrongan tidak ditemukan" />;
  const { orang, saya, pernahBayar } = potret.data;
  return (
    <main className="mx-auto flex w-full max-w-[36rem] flex-1 flex-col px-sisi">
      <Kepala judul="Siapa yang bayarin?" kembaliKe={`/g/${token}`} />
      <FormTagihan
        tongkrongan={token}
        namaAwal={
          saya.length === 1 ? orang.find(({ id }) => id === saya[0])?.nama : ""
        }
        // Nama yang aksesnya tidak ada di browser ini pasti ditolak server.
        pilihan={orang
          .filter(({ id }) => saya.includes(id) || !pernahBayar.includes(id))
          .map(({ nama }) => nama)}
      />
    </main>
  );
}
