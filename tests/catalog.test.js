import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import rows from "../src/catalog.json" with { type: "json" };
import { compileSolid } from "../src/compiler/index.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
test("every component has one compilable example", () => {
  const source = readFileSync("src/solid.tsx", "utf8");
  assert.deepEqual(
    rows.map((r) => r.name).sort(),
    [...source.matchAll(/export function (\w+)/g)].map((m) => m[1]).sort(),
  );
  for (const row of rows) {
    assert.ok(row.example.includes("<" + row.name));
    compileSolid("export const Example=()=>(" + row.example + ")");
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
