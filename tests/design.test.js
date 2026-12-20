import assert from "node:assert/strict";
import test from "node:test";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import tokens from "../src/tokens.json" with { type: "json" };
test("offline design harness builds all palette bindings, styles and instances once", async () => {
  const collections = [],
    colors = [],
    styles = [],
    nodes = [];
  const figma = {
    variables: {
      getLocalVariableCollectionsAsync: async () => collections,
      createVariableCollection(name) {
        const c = { name, defaultModeId: "one" };
        collections.push(c);
        return c;
      },
      createVariable(name, col, type) {
        return {
          setValueForMode(mode, v) {
            assert.equal(mode, col.defaultModeId);
            if (type === "COLOR") colors.push(v);
          },
        };
      },
      setBoundVariableForPaint: (p, key, v) => ({ ...p, binding: v }),
    },
    createTextStyle() {
      const s = {};
      styles.push(s);
      return s;
    },
    createComponent() {
      const node = {
        resize(width, height) {
          this.width = width;
          this.height = height;
        },
        appendChild(text) {
          this.text = text;
        },
      };
      nodes.push(node);
      return node;
    },
    createText: () => ({ height: 18 }),
    loadFontAsync: async () => {},
    viewport: { scrollAndZoomIntoView() {} },
  };
  const run = () =>
    new Promise((resolve) => {
      figma.closePlugin = resolve;
      vm.runInNewContext(readFileSync("dist/design/plugin.js", "utf8"), {
        figma,
      });
    });
  assert.match(await run(), /Created/);
  assert.match(await run(), /already exists/);
  assert.equal(styles.length, tokens.scale.type.length);
  assert.equal(nodes.length, 3 * Object.keys(tokens.themes).length);
  assert.ok(nodes.some((n) => n.name === "Overprint/overprint-ink/Panel"));
  for (const node of nodes) {
    assert.equal(node.text.x, 16);
    if (node.name.endsWith("/Panel")) assert.equal(node.text.y, 16);
    else {
      assert.equal(node.height, 44);
      assert.equal(node.text.y + node.text.height / 2, node.height / 2);
    }
  }
  assert.ok(nodes.every((n) => n.cornerRadius === 0));
  assert.equal(
    colors.length,
    Object.values(tokens.themes).flatMap((t) => Object.keys(t.colors)).length,
  );
  assert.ok(nodes.every((n) => n.fills[0].binding));
});
