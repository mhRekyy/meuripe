import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
import { configDefaults, defineConfig } from "vitest/config";

const jalur = (tujuan: string) => fileURLToPath(new URL(tujuan, import.meta.url));

export default defineConfig(({ mode }) => {
  // npm run test:db: tes terhadap Supabase lokal, dengan kunci dari .env.local.
  const db = mode === "db";
  return {
    resolve: {
      alias: {
        "@": jalur("./src"),
        // Di luar Next.js paket ini selalu melempar error.
        "server-only": jalur("./node_modules/server-only/empty.js"),
      },
    },
    test: {
      environment: "node",
      include: [db ? "src/**/*.db.test.ts" : "src/**/*.test.{ts,tsx}"],
      exclude: [...configDefaults.exclude, ...(db ? [] : ["src/**/*.db.test.ts"])],
      ...(db && {
        env: loadEnv("development", jalur("."), ["NEXT_PUBLIC_SUPABASE_", "SUPABASE_"]),
        testTimeout: 20_000,
      }),
    },
  };
});
