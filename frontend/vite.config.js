import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Puerto del backend Spring Boot (8081 si se arranca con iniciar.ps1)
const BACKEND = process.env.BACKEND_URL || "http://localhost:8081";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // En desarrollo, las llamadas a /api se reenvian al backend
    proxy: { "/api": BACKEND }
  },
  build: {
    // El build de produccion se copia dentro de Spring Boot para
    // que el backend sirva el frontend React en el mismo puerto
    outDir: "../backend/src/main/resources/static",
    emptyOutDir: true
  }
});
