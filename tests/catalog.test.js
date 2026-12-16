import test from "node:test";
import assert from "node:assert/strict";
import { display } from "../tools/examples.js";
import { bundleLibrary } from "../tools/solid.js";
import manifest from "../package.json" with { type: "json" };
import rows from "../src/catalog.json" with { type: "json" };
import { compileSolid } from "../src/compiler/index.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
test("every public component has one compilable example", async () => {
  const { metafile } = await bundleLibrary();
  const [entry] = Object.values(metafile.outputs);
  assert.deepEqual(rows.map((r) => r.name).sort(), entry.exports.sort());
  assert.ok(
    entry.imports.length &&
      entry.imports.every((i) => i.external && /^solid-js(\/|$)/.test(i.path)),
  );
  for (const [i, row] of rows.entries()) {
    assert.ok(row.example.includes("<" + row.name));
    assert.match(display[i], /import "@vincentkoc\/overprint\/css"/);
    assert.ok(
      display[i].includes("export default function " + row.name + "Example("),
    );
    compileSolid(display[i], row.name + ".tsx");
  }
});
test("lookup over stdio handles the index, known and unknown names", async () => {
  const client = new Client({ name: "check", version: "1" });
  try {
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: ["src/mcp.js"],
      }),
    );
    assert.equal(client.getServerVersion().version, manifest.version);
    for (const [args, pattern] of [
      [{}, /Button/],
      [{ name: "chart" }, /time series/],
      [{ name: "unknown" }, /Unknown component/],
    ]) {
      const result = await client.callTool({
        name: "overprint_lookup",
        arguments: args,
      });
      assert.match(result.content[0].text, pattern);
    }
  } finally {
    await client.close();
  }
});
