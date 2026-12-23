import type { Metadata } from "next";
import { Suspense } from "react";
import { LayarMemuat } from "@/components/layar-memuat";
import { Halaman } from "./halaman";

export const metadata: Metadata = {
  title: "Isi pesanan | Meuripé",
  robots: { index: false, follow: false },
};

export default function HalamanIsi({ params }: PageProps<"/t/[token]">) {
  return (
    <Suspense fallback={<LayarMemuat />}>
      <Halaman params={params} />
    </Suspense>
  );
}
