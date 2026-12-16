#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import { compileTokens, compileSolid } from "./index.js";
const [kind, input, output, ...rest] = process.argv.slice(2);
try {
  if (!["tokens", "solid"].includes(kind) || !input || !output || rest.length)
    throw Error(
      "Usage: overprint tokens source.json output.css | overprint solid source.tsx output.js",
    );
  const source = await readFile(input, "utf8");
  const result =
    kind === "tokens"
      ? compileTokens(JSON.parse(source))
      : compileSolid(source, input);
  await writeFile(output, result, { flag: "wx" });
} catch (error) {
  console.error(
    error.code === "EEXIST"
      ? "Output exists. Choose a new file."
      : error.message,
  );
  process.exitCode = 1;
}
