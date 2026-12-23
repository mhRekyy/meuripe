"use client";

import { useState, type FormEvent } from "react";
import { namaSudahAda } from "@/lib/tagihan";
import { KolomInput } from "./kolom-input";
import { Tombol } from "./tombol";

export function FormNama({
  terpakai,
  label,
  tombol,
  onNama,
}: {
  /** Nama yang sudah ada di tagihan ini. */
  terpakai: string[];
  label: string;
  tombol: string;
  onNama: (nama: string) => void;
}) {
  const [nama, setNama] = useState("");
  const [error, setError] = useState<string>();

  function kirim(e: FormEvent) {
    e.preventDefault();
    if (nama.trim() === "") return setError("Isi namanya dulu.");
    if (namaSudahAda(terpakai, nama)) {
      return setError(`${nama.trim()} sudah ada. Pakai nama lain.`);
    }
    onNama(nama);
  }

  return (
    <form onSubmit={kirim} noValidate>
      <KolomInput
        label={label}
        placeholder="Budi"
        autoComplete="off"
        maxLength={60}
        value={nama}
        onChange={({ target }) => {
          setNama(target.value);
          setError(undefined);
        }}
        error={error}
      />
      <Tombol type="submit" className="mt-6 w-full">
        {tombol}
      </Tombol>
    </form>
  );
}
