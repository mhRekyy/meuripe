/** Pesan kesalahan yang menempel di atas layar sampai ditutup. */
export function BilahGalat({
  galat,
  onTutup,
}: {
  galat?: string;
  onTutup: () => void;
}) {
  if (!galat) return null;
  return (
    <div
      role="alert"
      className="sticky top-0 z-20 border-b border-garis bg-latar"
    >
      <div className="mx-auto flex max-w-[60rem] items-center justify-between gap-4 px-sisi py-2 text-kecil">
        <p className="text-error">{galat}</p>
        <button
          type="button"
          className="tekan min-h-sentuh shrink-0 font-semibold underline underline-offset-4"
          onClick={onTutup}
        >
          Tutup
        </button>
      </div>
    </div>
  );
}
