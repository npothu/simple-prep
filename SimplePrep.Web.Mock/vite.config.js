import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "path";

// The app is a multi-page static site: index.html is the SPA, auth.html is the
// MSAL redirect bridge that must be served at /auth.html (the registered
// redirect URI). Both are emitted into dist/ for Azure Static Web Apps.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },
  build: {
    outDir: "dist",
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        auth: resolve(__dirname, "auth.html"),
      },
    },
  },
});
