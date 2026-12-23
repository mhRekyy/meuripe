"use client";

import { useId, useLayoutEffect, useRef, type ComponentProps } from "react";
import { bacaRupiah, formatRibuan } from "@/lib/rupiah";

type PropsKolom = ComponentProps<"input"> & {
  label: string;
  error?: string;
  awalan?: string;
};

export function KolomInput({ label, error, awalan, ...props }: PropsKolom) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-kecil font-medium">
        {label}
      </label>
      <div
        className={`flex min-h-tombol items-center gap-2 rounded-tombol border bg-white px-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-teks ${error ? "border-error" : "border-garis-input"}`}
      >
        {awalan && <span className="text-sekunder">{awalan}</span>}
        <input
          id={id}
          className="min-h-tombol w-full min-w-0 bg-transparent text-isi tabular-nums outline-none placeholder:text-sekunder"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          {...props}
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-2 text-kecil text-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function KolomRupiah({
  nilai,
  onNilai,
  ...props
}: Omit<PropsKolom, "value" | "onChange" | "awalan" | "ref"> & {
  nilai: number | null;
  onNilai: (nilai: number | null) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const digitSetelahKursor = useRef<number | null>(null);
  const teks = nilai === null ? "" : formatRibuan(nilai);

  // Titik ribuan bisa bergeser saat mengetik, jadi posisi kursor dipulihkan
  // berdasarkan jumlah digit di sebelah kanannya.
  useLayoutEffect(() => {
    const input = ref.current;
    let sisa = digitSetelahKursor.current;
    if (!input || sisa === null) return;
    digitSetelahKursor.current = null;
    let posisi = input.value.length;
    while (sisa > 0 && posisi > 0) {
      posisi--;
      if (/\d/.test(input.value[posisi])) sisa--;
    }
    input.setSelectionRange(posisi, posisi);
  });

  return (
    <KolomInput
      {...props}
      ref={ref}
      awalan="Rp"
      inputMode="numeric"
      autoComplete="off"
      value={teks}
      onChange={({ target }) => {
        const kursor = target.selectionStart ?? target.value.length;
        digitSetelahKursor.current = target.value
          .slice(kursor)
          .replace(/\D/g, "").length;
        onNilai(bacaRupiah(target.value));
      }}
    />
  );
}
