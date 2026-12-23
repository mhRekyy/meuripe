import type { Metadata } from "next";
import { LayarTagihan } from "@/components/layar-tagihan";

export const metadata: Metadata = { title: "Isi pesanan | Meuripé" };

export default function HalamanIsi() {
  return <LayarTagihan aktif="isi" />;
}
