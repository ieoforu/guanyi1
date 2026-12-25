import { defineConfig } from "vite";
import solid from "@solidjs/vite-plugin";
import stylex from "@stylexjs/unplugin";

const proxy = {
  "/api": {
    target: "http://127.0.0.1:8787",
    headers: { "X-Real-IP": "127.0.0.1" },
  },
};
export default defineConfig({
  plugins: [
    stylex.vite({
      useCSSLayers: true,
      cssInjectionTarget: (file) =>
        file.includes("main-") && file.endsWith(".css"),
    }),
    solid({ refresh: false }),
  ],
  server: {
    proxy,
    fs: {
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem}",
        "**/.git/**",
        "**/server/**",
        "**/*.db*",
        "**/*.sqlite*",
      ],
    },
  },
  preview: { proxy },
  build: {
    manifest: true,
    rollupOptions: { input: ["index.html", "invite.html"] },
  },
});
