const bentuk = {
  tambah: "M12 5v14M5 12h14",
  kurang: "M5 12h14",
  centang: "M5 12.5l4.5 4.5L19 7.5",
  bawah: "M6 9l6 6 6-6",
  kembali: "M19 12H5M11 6l-6 6 6 6",
};

export function Ikon({ nama }: { nama: keyof typeof bentuk }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={bentuk[nama]} />
    </svg>
  );
}
