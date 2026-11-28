import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const proxy = {
    "/api": {
      target: env.API_PROXY_TARGET || "http://127.0.0.1:8001",
      changeOrigin: false,
    },
  };

  return {
    base: "/admin/",
    plugins: [react()],
    define: { "import.meta.env.VITE_STUDIO_API_PENDING": JSON.stringify(Boolean(env.VERCEL && !env.API_PROXY_TARGET)) },
    server: { host: "127.0.0.1", port: 5174, strictPort: true, proxy },
    preview: { host: "127.0.0.1", port: 5174, strictPort: true, proxy },
  };
});
