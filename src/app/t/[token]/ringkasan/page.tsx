import type { Metadata } from "next";
import { Suspense } from "react";
import { LayarMemuat } from "@/components/layar-memuat";
import { Halaman } from "../halaman";

export const metadata: Metadata = {
  title: "Ringkasan | Meuripé",
  robots: { index: false, follow: false },
};

export default function HalamanRingkasan({ params }: PageProps<"/t/[token]/ringkasan">) {
  return (
    <Suspense fallback={<LayarMemuat />}>
      <Halaman params={params} />
    </Suspense>
  );
}
