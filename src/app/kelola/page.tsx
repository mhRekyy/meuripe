import type { Metadata } from "next";
import { LayarAktivasi } from "@/components/layar-aktivasi";

// Pratinjau link tidak boleh menyebut nama atau isi tagihan.
export const metadata: Metadata = {
  title: "Aktifkan link kelola | Meuripé",
  description: "Bayarin dulu, beres belakangan.",
  referrer: "no-referrer",
  robots: { index: false, follow: false, nocache: true },
};

export default function HalamanKelola() {
  return <LayarAktivasi />;
}
