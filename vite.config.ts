import path from "node:path"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

// الصفحات بتتعرض من go.weslat.net/drivers/ ومن weslat-drivers.vercel.app، فالمسارات نسبية
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
  build: {
    outDir: "dist",
    rollupOptions: { input: { index: path.resolve(import.meta.dirname, "index.html"), admin: path.resolve(import.meta.dirname, "admin.html") } },
  },
})
