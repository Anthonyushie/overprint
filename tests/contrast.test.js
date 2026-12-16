import test from "node:test";
import assert from "node:assert/strict";
import tokens from "../src/tokens.json" with { type: "json" };
import { contrast, channels } from "../src/compiler/index.js";

test("Night separates plum surfaces from neutral type and illustration inks", () => {
  const c = tokens.themes["overprint-night"].colors;
  let previous = 0;
  for (const role of ["paper", "rail", "panel", "well"]) {
    const [r, g, b] = channels(c[role]);
    assert.ok(b > r && r > g && b - g < 0.08, role);
    assert.ok(b > previous, role);
    previous = b;
  }
  assert.ok(Math.max(...channels(c.paper)) < 0.1);
  assert.ok(Math.max(...channels(c.ink)) - Math.min(...channels(c.ink)) < 0.04);
  assert.notEqual(c.primary, c.blue);
  assert.notEqual(c.action, c.cyan);
  for (const surface of ["paper", "rail", "panel", "well", "highlight"]) {
    for (const role of [
      "cyan",
      "violet",
      "muted",
      "ink",
      "good",
      "danger",
      "action",
    ])
      assert.ok(contrast(c[surface], c[role]) >= 4.5, role + " on " + surface);
    assert.ok(contrast(c.selected, c[surface]) >= 3, "selected on " + surface);
  }
});
test("all themes retain readable action, selection and focus pairs", () => {
  for (const { colors: c } of Object.values(tokens.themes)) {
    for (const role of ["action", "primary", "selected"])
      assert.ok(contrast(c[role], c["on-" + role]) >= 4.5, role);
    for (const surface of ["paper", "panel", "rail", "well", "highlight"]) {
      assert.ok(contrast(c[surface], c.action) >= 4.5);
      assert.ok(contrast(c[surface], c.edge) >= 3);
    }
  }
});
