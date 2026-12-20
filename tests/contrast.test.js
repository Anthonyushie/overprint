import { chromium } from "playwright";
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

function hex(rgb) {
  assert.match(rgb, /^rgb\(/);
  return (
    "#" +
    rgb
      .match(/\d+/g)
      .map((n) => Number(n).toString(16).padStart(2, "0"))
      .join("")
  );
}

test("rendered control text, keyboard focus and selection survive state changes", async (t) => {
  const browser = await chromium.launch({ channel: "chromium" });
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.setContent(`<main class="op" tabindex="-1">
  <button class="op-button" data-tone="primary">Create</button>
  <button class="op-button" aria-pressed="true">Grid</button>
  <button class="op-tab" aria-selected="true" role="tab">Report</button>
  <input class="op-input" aria-invalid="true" value="Invalid">
  <button class="op-button" disabled aria-busy="true">Saving</button>
  <button class="op-button" disabled>Next</button>
  <input class="op-input" disabled value="Locked">
  <button class="op-tab" role="tab" aria-selected="true" disabled>Current</button>
  </main>`);
  await page.addStyleTag({ path: "dist/library/overprint.css" });
  const controls = page.locator("main > *");
  async function check(control, label) {
    const s = await control.evaluate((el) => {
      const css = getComputedStyle(el);
      const selection = getComputedStyle(el, "::selection");
      return {
        fg: css.color,
        bg: css.backgroundColor,
        opacity: css.opacity,
        outline: css.outlineColor,
        width: css.outlineWidth,
        edge: css.borderColor,
        text: selection.color,
        fill: selection.backgroundColor,
      };
    });
    assert.equal(s.opacity, "1", label);
    assert.ok(contrast(hex(s.fg), hex(s.bg)) >= 4.5, label);
    assert.ok(
      contrast(hex(s.text), hex(s.fill)) >= 4.5,
      label + " text selection",
    );
    return s;
  }
  for (const [theme, { colors }] of Object.entries(tokens.themes)) {
    await page.mouse.move(0, 0);
    await page.locator("main").evaluate((e, key) => {
      e.dataset.theme = key;
      e.focus();
    }, theme);
    for (const control of await controls.all()) {
      const label =
        theme + " " + (await control.evaluate((e) => e.value || e.textContent));
      const s = await check(control, label);
      if (
        await control.evaluate((e) =>
          e.matches('[aria-pressed="true"],[aria-selected="true"]'),
        )
      )
        assert.equal(hex(s.bg), colors.selected);
      if (await control.getAttribute("aria-invalid"))
        assert.equal(hex(s.edge), colors.danger);
      if (await control.isDisabled()) continue;
      await page.keyboard.press("Tab");
      assert.ok(
        await control.evaluate((e) => e.matches(":focus-visible")),
        label,
      );
      const focused = await check(control, label + " focus");
      assert.ok(parseFloat(focused.width) >= 2);
      assert.ok(contrast(hex(focused.outline), colors.paper) >= 3);
      await control.hover();
      await check(control, label + " hover");
      await page.mouse.down();
      await check(control, label + " active");
      await page.mouse.up();
      await page.mouse.move(0, 0);
    }
  }
});

test("Ink keeps neutral steps from paper through elevated wells", () => {
  const { scheme, colors } = tokens.themes["overprint-ink"];
  assert.equal(scheme, "dark");
  let previous = 0;
  for (const key of [
    "paper",
    "rail",
    "panel",
    "well",
    "rule",
    "edge",
    "muted",
    "ink",
  ]) {
    const [r, g, b] = channels(colors[key]);
    assert.ok(r === g && g === b && r > previous, key);
    previous = r;
  }
});
