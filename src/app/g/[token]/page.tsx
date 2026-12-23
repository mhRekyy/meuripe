import type { Metadata } from "next";
import { Suspense } from "react";
import { LayarMemuat } from "@/components/layar-memuat";
import { LayarTongkrongan } from "@/components/layar-tongkrongan";
import { TanpaTagihan } from "@/components/tanpa-tagihan";
import { bacaHalaman } from "./baca";

export const metadata: Metadata = {
  title: "Saldo tongkrongan | Meuripé",
  robots: { index: false, follow: false },
};

export default function HalamanTongkrongan({ params }: PageProps<"/g/[token]">) {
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
  return <LayarTongkrongan token={token} awal={potret} />;
}
