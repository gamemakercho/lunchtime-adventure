// Keep Jua's complete Hangul coverage. Inline small ranges and ship WOFF2 only.
export default {
  base: "./",
  plugins: [
    {
      name: "jua-woff2",
      enforce: "pre",
      transform(code, id) {
        if (!id.replaceAll("\\", "/").endsWith("@fontsource/jua/index.css"))
          return;
        return code.replace(/,\s*url\([^)]+\.woff\)\s*format\('woff'\)/g, "");
      },
    },
  ],
  build: {
    assetsInlineLimit: 10240,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/phaser/")) return "phaser";
        },
      },
    },
  },
};
