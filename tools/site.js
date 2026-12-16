import { readFile, copyFile } from "node:fs/promises";
import { build } from "esbuild";
import { compileSolid } from "../src/compiler/index.js";
import rows from "../src/catalog.json" with { type: "json" };
import { resolve } from "node:path";
const state = {
  count: "0",
  choice: '"a"',
  enabled: "false",
  page: "1",
  open: "false",
};
function snippet(row) {
  const start = Object.entries(state)
    .filter(([key]) => row.example.includes(key + "()"))
    .map(
      ([key, v]) =>
        "  const [" +
        key +
        ", set" +
        key[0].toUpperCase() +
        key.slice(1) +
        "] = createSignal(" +
        v +
        ");",
    );
  const names = rows
    .filter((c) => new RegExp("<" + c.name + "\\b").test(row.example))
    .map((c) => c.name);
  return {
    names,
    body: [
      "function " + row.name + "Example() {",
      ...start,
      "  return (" + row.example + ");",
      "}",
    ].join("\n"),
  };
}
const sources = rows.map(snippet);
const display = sources.map(
  (s) =>
    'import {createSignal} from "solid-js";\nimport {' +
    s.names.join(", ") +
    '} from "@vincentkoc/overprint/solid";\n\n' +
    s.body,
);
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
    b.onLoad({ filter: /\.tsx$/ }, async (args) => {
      const code =
        args.namespace === "generated"
          ? examples
          : await readFile(args.path, "utf8");
      return {
        contents: compileSolid(code, args.path),
        loader: "js",
        resolveDir:
          args.namespace === "generated"
            ? resolve("site")
            : resolve(args.path, ".."),
      };
    });
  },
};
await build({
  entryPoints: ["site/app.tsx"],
  bundle: true,
  platform: "browser",
  format: "esm",
  plugins: [plugin],
  outfile: "dist/app.js",
  minify: true,
});
for (const path of [
  "index.html",
  "native.html",
  "site.css",
  "desk.css",
  "press.css",
])
  await copyFile("site/" + path, "dist/" + path);
