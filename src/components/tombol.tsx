import type { ComponentProps } from "react";

const gaya = {
  utama: "bg-teks text-white",
  garis: "border border-garis-input",
  teks: "underline underline-offset-4",
};

export function Tombol({
  jenis = "utama",
  className = "",
  ...props
}: ComponentProps<"button"> & { jenis?: keyof typeof gaya }) {
  return (
    <button
      type="button"
      className={`tekan min-h-tombol rounded-tombol px-5 text-isi font-semibold ${gaya[jenis]} ${className}`}
      {...props}
    />
  );
}
