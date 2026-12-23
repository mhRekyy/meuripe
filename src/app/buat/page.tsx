import type { Metadata } from "next";
import { Kepala } from "@/components/kepala";
import { FormTagihan } from "./form-tagihan";

export const metadata: Metadata = { title: "Buat tagihan | Meuripé" };

export default function BuatTagihan() {
  return (
    <main className="mx-auto flex w-full max-w-[36rem] flex-1 flex-col px-sisi">
      <Kepala judul="Siapa yang bayarin?" kembaliKe="/" />
      <FormTagihan />
    </main>
  );
}
