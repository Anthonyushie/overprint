#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
const rows = JSON.parse(
  readFileSync(new URL("./catalog.json", import.meta.url), "utf8"),
);
const server = new McpServer({ name: "overprint", version: "0.1.0" });
server.registerTool(
  "overprint_lookup",
  {
    description:
      "List Overprint components or retrieve a named Solid example and its usage notes.",
    annotations: { readOnlyHint: true, openWorldHint: false },
    inputSchema: { name: z.string().max(60).optional() },
  },
  async ({ name }) => {
    const result = name
      ? rows.find((x) => x.name.toLowerCase() === name.toLowerCase())
      : rows.map((x) => x.name);
    return {
      isError: !result,
      content: [
        {
          type: "text",
          text: result
            ? JSON.stringify(result)
            : "Unknown component. Omit name to see the list.",
        },
      ],
    };
  },
);
await server.connect(new StdioServerTransport());
