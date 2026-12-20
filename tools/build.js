import { mkdir, copyFile, readFile, writeFile, chmod } from "node:fs/promises";
import { build, transform } from "esbuild";
import { execFileSync } from "node:child_process";
import { bundleLibrary } from "./solid.js";
import { compileTokens } from "../src/compiler/index.js";
import { paperTile } from "./grain.js";
const dir = "dist/library/";
await mkdir(dir, { recursive: true });
const read = (p) => readFile(p, "utf8");
for (const name of ["geist", "geist-mono"]) {
  const base = "node_modules/@fontsource-variable/" + name + "/";
  await copyFile(
    base + "files/" + name + "-latin-wght-normal.woff2",
    dir + name + ".woff2",
  );
  await copyFile(base + "LICENSE", dir + name + "-OFL.txt");
}
for (const name of ["tokens.json", "catalog.json", "mcp.js"])
  await copyFile("src/" + name, dir + name);
await chmod(dir + "mcp.js", 0o755);
const styles = [
  "overprint",
  "graph",
  "telemetry",
  "charts",
  "conversation",
  "workspace",
];
const css = [
  compileTokens(),
  ":root{--op-grain:" + paperTile() + "}",
  ...(await Promise.all(styles.map((name) => read("src/" + name + ".css")))),
].join("\n");
await writeFile(
  dir + "overprint.css",
  (await transform(css, { loader: "css", minify: true })).code,
);
await writeFile(
  dir + "solid.js",
  (await bundleLibrary()).outputFiles[0].contents,
);
execFileSync(
  process.execPath,
  ["node_modules/typescript/bin/tsc", "--project", "tools/declarations.json"],
  { stdio: "inherit" },
);
console.log("Built private library");

await build({
  entryPoints: ["src/interop.ts", "src/vue.ts", "src/react.ts"],
  format: "esm",
  platform: "browser",
  outdir: dir,
});
await build({
  entryPoints: ["design/plugin.ts"],
  outfile: "dist/design/plugin.js",
  format: "iife",
  target: "es2018",
  bundle: true,
});
await copyFile("design/manifest.json", "dist/design/manifest.json");

await import("./site.js");
