import { formatRupiah } from "@/lib/rupiah";
import { Ikon } from "./ikon";

const tombolBulat =
  "tekan flex size-sentuh shrink-0 items-center justify-center rounded-full border border-garis-input";

export function BarisMenu({
  nama,
  harga,
  jumlah,
  onTambah,
  onKurang,
}: {
  nama: string;
  harga: number;
  jumlah: number;
  onTambah: () => void;
  onKurang: () => void;
}) {
  return (
    <li className="flex items-center gap-3 border-b border-garis py-3">
      <div className="min-w-0 flex-1">
        <p className="font-medium wrap-anywhere">{nama}</p>
        <p className="text-kecil text-sekunder tabular-nums">
          {formatRupiah(harga)}
        </p>
      </div>
      {jumlah > 0 && (
        <>
          <button
            type="button"
            className={tombolBulat}
            onClick={onKurang}
            aria-label={`Kurangi ${nama}`}
          >
            <Ikon nama="kurang" />
          </button>
          <span className="min-w-6 text-center font-semibold tabular-nums">
            {jumlah}
          </span>
        </>
      )}
      <button
        type="button"
        className={tombolBulat}
        onClick={onTambah}
        aria-label={`Tambah ${nama}`}
      >
        <Ikon nama="tambah" />
      </button>
    </li>
  );
}
