import type { Metadata } from "next";
import { LayarTagihan } from "@/components/layar-tagihan";

export const metadata: Metadata = { title: "Ringkasan | Meuripé" };

export default function HalamanRingkasan() {
  return <LayarTagihan aktif="ringkasan" />;
}
