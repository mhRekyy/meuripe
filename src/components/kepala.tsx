import Link from "next/link";
import { Ikon } from "./ikon";

export function Kepala({
  judul,
  kembaliKe,
  className = "",
}: {
  judul: string;
  kembaliKe: string;
  className?: string;
}) {
  return (
    <header className={`pt-3 pb-6 ${className}`}>
      <Link
        href={kembaliKe}
        aria-label="Kembali"
        className="tekan -ml-3 flex size-sentuh items-center justify-center rounded-full"
      >
        <Ikon nama="kembali" />
      </Link>
      <h1 className="mt-3 font-judul text-judul font-bold wrap-anywhere">
        {judul}
      </h1>
    </header>
  );
}
