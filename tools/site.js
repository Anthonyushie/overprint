import { solidFiles } from "./solid.js";
import { copyFile } from "node:fs/promises";
import { build } from "esbuild";
import { compileSolid } from "../src/compiler/index.js";
import rows from "../src/catalog.json" with { type: "json" };
import { resolve } from "node:path";
import { sources, display } from "./examples.js";
const examples = [
  'import {createSignal} from "solid-js";',
  "import {" + rows.map((c) => c.name).join(",") + '} from "../src/solid";',
  ...sources.map((s) => s.body),
  "export const examples=[" +
    rows.map((c) => c.name + "Example").join(",") +
    "];",
  "export const exampleSources=" + JSON.stringify(display),
].join("\n");
const plugin = {
  name: "solid",
  setup(b) {
    b.onResolve({ filter: /^virtual:examples$/ }, () => ({
      path: "examples.tsx",
      namespace: "generated",
    }));
    b.onLoad({ filter: /\.tsx$/, namespace: "generated" }, (args) => ({
      contents: compileSolid(examples, args.path),
      loader: "js",
      resolveDir: resolve("site"),
    }));
  },
};
await build({
  entryPoints: ["site/app.tsx"],
  bundle: true,
  platform: "browser",
  format: "esm",
  plugins: [plugin, solidFiles],
  outfile: "dist/app.js",
  minify: true,
});
for (const path of [
  "index.html",
  "native.html",
  "site.css",
  "desk.css",
  "press.css",
  "lab.css",
])
  await copyFile("site/" + path, "dist/" + path);
