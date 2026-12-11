import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const mock = fileURLToPath(new URL("./mockClient.ts", import.meta.url));
export default defineConfig({
  root: fileURLToPath(new URL("../..", import.meta.url)),
  plugins: [{ name: "mock-base44", enforce: "pre", resolveId: (id) => (id.endsWith("api/base44Client") ? mock : null) }, react()],
});
