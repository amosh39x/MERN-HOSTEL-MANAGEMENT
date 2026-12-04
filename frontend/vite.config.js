import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// During "npm run dev", requests to /api are forwarded to the Express backend,
// so you don't need to deal with CORS or hard-code the backend URL.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": { target: process.env.VITE_PROXY_TARGET || "http://localhost:5000", changeOrigin: true },
    },
  },
});
