import { defineConfig } from "vite";
import solid from "@solidjs/vite-plugin";
import stylex from "@stylexjs/unplugin/vite";

const proxy = {
  "/api": {
    target: "http://127.0.0.1:8787",
    headers: { "X-Real-IP": "127.0.0.1" },
  },
};
export default defineConfig({
  plugins: [
    stylex({
      // The HTML entries declare the base layer before Vite injects StyleX.
      // Unlayered component and responsive overrides keep their specificity.
      useCSSLayers: true,
      classNamePrefix: "gyx",
      cssInjectionTarget: (file) =>
        file.includes("main-") && file.endsWith(".css"),
    }),
    solid(),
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
    rollupOptions: {
      input: ["index.html", "invite.html"],
      output: {
        // The static publisher accepts a single extension on shared JS chunks.
        chunkFileNames: ({ name }) =>
          name.includes(".")
            ? "assets/" + name.replaceAll(".", "-") + "-[hash].js"
            : "assets/[name]-[hash].js",
      },
    },
  },
});
