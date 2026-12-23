import { BilahAksi } from "@/components/bilah-aksi";
import { TautanLanjut } from "@/components/tautan-lanjut";
import { TautanTombol } from "@/components/tombol";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-[60rem] flex-1 flex-col px-sisi sm:justify-center">
      <div className="my-auto py-bagian sm:my-0">
        <h1 className="font-judul text-[clamp(4rem,20vw,7rem)] leading-none font-bold tracking-tight">
          Meuripé
        </h1>
        <p className="mt-5 text-isi text-sekunder">
          Bayarin dulu, beres belakangan.
        </p>
      </div>
      <BilahAksi className="sm:mt-0 sm:w-72">
        <TautanTombol href="/buat" className="w-full">
          Buat tagihan
        </TautanTombol>
        <TautanLanjut />
      </BilahAksi>
    </main>
  );
}
