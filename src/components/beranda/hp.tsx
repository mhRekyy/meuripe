import type { ReactNode } from "react";

/** Bingkai HP di halaman depan. Isinya memakai komponen yang sama dengan aplikasi. */
export function Hp({ milik, children }: { milik: string; children: ReactNode }) {
  return (
    <figure className="flex min-w-0 flex-col">
      <figcaption className="mb-3 text-center text-kecil font-medium text-sekunder">
        {milik}
      </figcaption>
      <div className="flex flex-1 flex-col rounded-hp border-2 border-teks bg-latar p-2">
        <div
          aria-hidden="true"
          className="mx-auto mt-1 h-1.5 w-16 rounded-full bg-teks"
        />
        <div className="flex flex-1 flex-col px-3 pt-5 pb-3">{children}</div>
      </div>
    </figure>
  );
}
