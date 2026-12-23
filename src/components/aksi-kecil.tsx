export function AksiKecil({
  label,
  untuk,
  polos = false,
  onClick,
}: {
  label: string;
  /** Nama orangnya, untuk pembaca layar. */
  untuk: string;
  polos?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`tekan min-h-sentuh rounded-tombol px-4 font-semibold ${polos ? "underline underline-offset-4" : "border border-garis-input"}`}
      onClick={onClick}
      aria-label={`${label}, ${untuk}`}
    >
      {label}
    </button>
  );
}
