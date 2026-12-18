import { defineConfig } from "vite";
export default defineConfig({
  base: "/bangkok-builder/",
  build: {
    chunkSizeWarningLimit: 650,
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [{ name: "three", test: /three[\\/]build/ }] },
      },
    },
  },
});
