import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/node_modules/recharts/")) return "charts";
          if (id.includes("/node_modules/lucide-react/")) return "icons";
          if (
            id.includes("/node_modules/socket.io-client/") ||
            id.includes("/node_modules/engine.io-client/")
          )
            return "realtime";
          if (
            id.includes("/node_modules/react/") ||
            id.includes("/node_modules/react-dom/") ||
            id.includes("/node_modules/scheduler/")
          )
            return "react-vendor";
        },
      },
    },
  },
  server: {
    proxy: {
      "/api": "https://traacker-bk.onrender.com",
      "/socket.io": {
        target: "https://traacker-bk.onrender.com",
        ws: true,
      },
    },
  },
});
