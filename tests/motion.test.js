import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "../tools/preview.js";

async function open(t, route) {
  const { server, url } = await preview();
  t.after(() => server.close());
  const browser = await chromium.launch({ channel: "chromium" });
  t.after(() => browser.close());
  const p = await browser.newPage({ reducedMotion: "no-preference" });
  p.setDefaultTimeout(6000);
  await p.goto(url + route);
  await p.locator("h1").waitFor();
  await p.evaluate(() => document.fonts.ready);
  return p;
}

test("tooltip waits for hover intent, cancels pending work and responds immediately to focus", async (t) => {
  const p = await open(t, "?group=overlays#components");
  const wrapper = p.locator(".op-tip");
  const button = p.getByRole("button", { name: "What is gsm?" });
  const tip = p.locator('[role="tooltip"]');
  await p.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await p.clock.pauseAt(new Date("2026-01-01T00:01:00Z"));
  const enter = () =>
    wrapper.dispatchEvent("pointerenter", { pointerType: "mouse" });
  const leave = () =>
    wrapper.dispatchEvent("pointerleave", { pointerType: "mouse" });
  await enter();
  await p.clock.runFor(160);
  await leave();
  await p.clock.runFor(300);
  assert.ok(await tip.isHidden());
  await enter();
  await p.keyboard.press("Escape");
  await p.clock.runFor(300);
  assert.ok(await tip.isHidden());
  await leave();
  await enter();
  await p.clock.runFor(279);
  assert.ok(await tip.isHidden());
  await p.clock.runFor(1);
  assert.ok(await tip.isVisible());
  await p.keyboard.press("Escape");
  assert.ok(await tip.isHidden());
  await leave();
  await enter();
  await button.focus();
  assert.ok(await tip.isVisible());
  await leave();
  assert.ok(await tip.isVisible());
  await p.keyboard.press("Escape");
  await p.clock.runFor(300);
  assert.ok(await tip.isHidden());
  await button.blur();
  await wrapper.dispatchEvent("pointerenter", { pointerType: "touch" });
  await p.clock.runFor(300);
  assert.ok(await tip.isHidden());
  await button.dispatchEvent("click");
  assert.ok(await tip.isVisible());
  await button.blur();
  assert.ok(await tip.isHidden());
});
