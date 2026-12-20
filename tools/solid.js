import { readFile } from "node:fs/promises";
import { build } from "esbuild";
import { compileSolid } from "../src/compiler/index.js";

export const solidFiles = {
  name: "solid-files",
  setup(b) {
    b.onLoad({ filter: /\.tsx$/, namespace: "file" }, async ({ path }) => ({
      contents: compileSolid(await readFile(path, "utf8"), path),
      loader: "js",
    }));
  },
};
// Consumers share one Solid runtime, including the DOM helpers the compiler emits.
export function bundleLibrary() {
  return build({
    entryPoints: ["src/solid.tsx"],
    bundle: true,
    platform: "browser",
    format: "esm",
    external: ["solid-js"],
    plugins: [solidFiles],
    // Keep whitespace so esbuild retains the pure annotations for consumers.
    minifyIdentifiers: true,
    minifySyntax: true,
    metafile: true,
    write: false,
  });
}
