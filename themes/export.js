import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { editors } from "./editors.js";
import { terminal } from "./terminal.js";
import { web } from "./web.js";

function source(path) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

const dir = process.argv[2];
if (!dir || process.argv.length !== 3) {
  throw new Error("Usage: node themes/export.js <new directory>");
}

// Never merge exports into a user's live editor or terminal configuration.
mkdirSync(dir);
for (const [name, value] of Object.entries({
  ...editors,
  ...terminal,
  ...web,
  "docsify/overprint.css": source("./docsify/overprint.css"),
  "docsify/example.md": source("./docsify/example.md"),
  "marp/overprint.css": source("./marp/overprint.css"),
  "marp/example.md": source("./marp/example.md"),
  "LICENSE-MIT": source("../LICENSE-MIT"),
})) {
  const file = join(dir, name);
  mkdirSync(dirname(file), { recursive: true });
  const text =
    typeof value === "string" ? value : JSON.stringify(value, null, 2);
  writeFileSync(file, text.trimEnd() + "\n", { flag: "wx" });
}
