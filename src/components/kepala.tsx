import Link from "next/link";
import { Ikon } from "./ikon";
import { TautanLayar } from "./tautan-layar";

export function Kepala({
  judul,
  kembaliKe,
  satuTagihan = false,
  className = "",
}: {
  judul: string;
  kembaliKe: string;
  /** Tujuannya layar lain di tagihan yang sama. */
  satuTagihan?: boolean;
  className?: string;
}) {
  const Tautan = satuTagihan ? TautanLayar : Link;
  return (
    <header className={`pt-3 pb-6 ${className}`}>
      <Tautan
        href={kembaliKe}
        aria-label="Kembali"
        className="tekan -ml-3 flex size-sentuh items-center justify-center rounded-full"
      >
        <Ikon nama="kembali" />
      </Tautan>
      <h1 className="mt-3 font-judul text-judul font-bold wrap-anywhere">
        {judul}
      </h1>
    </header>
  );
}
