import { resolve } from "path";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { generateResourcesFile } from "../../resources/shared/generate-resources.mjs";

function resourcesManifest() {
    return {
        name: "workspace-vue-resources-manifest",
        closeBundle() {
            generateResourcesFile(resolve(__dirname, "dist"));
        },
    };
}

export default defineConfig({
    base: "./",
    plugins: [vue(), resourcesManifest()],
    build: {
        modulePreload: { polyfill: false },
        minify: "esbuild",
        sourcemap: false,
        rollupOptions: {
            input: {
                index: resolve(__dirname, "index.html"),
            },
            output: {
                entryFileNames: "assets/[name].js",
                chunkFileNames: "assets/[name].js",
                assetFileNames: "assets/[name].[ext]",
            },
        },
    },
});
