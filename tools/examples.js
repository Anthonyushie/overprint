import { format } from "prettier";
import rows from "../src/catalog.json" with { type: "json" };
const state = {
  filters: "{} as Record<string,string>",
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

  const body = (jsx) =>
    [
      "function " + row.name + "Example() {",
      ...start,
      "return (" + jsx + ");",
      "}",
    ].join("\n");
  // The live demo inherits the page theme. Copied modules need their own root.
  const standalone = names.includes("Surface")
    ? row.example
    : "<Surface>" + row.example + "</Surface>";
  const imports = [...new Set(["Surface", ...names])];
  const module = [
    'import "@vincentkoc/overprint/css";',
    start.length ? 'import { createSignal } from "solid-js";' : "",
    "import { " + imports.join(", ") + ' } from "@vincentkoc/overprint/solid";',
    "export default " + body(standalone),
  ].join("\n");
  return {
    body: body(row.example),
    code: format(module, { parser: "typescript" }),
  };
}
export const sources = rows.map(snippet);
export const display = await Promise.all(sources.map((s) => s.code));
