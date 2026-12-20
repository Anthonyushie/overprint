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

test("queue feedback has a short lead-in while input and sorting stay synchronous", async (t) => {
  const p = await open(t, "#jobs");
  const row = p.locator(".queue tbody tr").first();
  const heading = p.getByRole("button", { name: "Job", exact: true });
  await row.hover();
  const timing = (locator) =>
    locator.evaluate((el) => {
      const s = getComputedStyle(el);
      return [
        s.transitionDelay,
        s.transitionDuration,
        s.animationName,
        s.animationDuration,
        s.animationDelay,
      ];
    });
  assert.deepEqual((await timing(row)).slice(0, 2), ["0.045s", "0.12s, 0.22s"]);
  await heading.click();
  assert.match(await row.innerText(), /#4100/);
  assert.equal((await timing(heading.locator("svg")))[1], "0.22s");
  const search = p.getByLabel("Search jobs");
  await search.fill("#4331");
  assert.match(await row.innerText(), /#4331/);
  const select = p.getByLabel("Select page");
  await select.check();
  const batch = p.locator(".batch");
  assert.deepEqual((await timing(batch)).slice(2), [
    "op-settle",
    "0.22s",
    "0.04s",
  ]);
  const checkReduced = async () => {
    assert.equal((await timing(batch))[2], "none");
    assert.equal((await timing(row))[1], "0s");
    assert.equal((await timing(heading.locator("svg")))[1], "0s");
  };
  await p.emulateMedia({ reducedMotion: "reduce" });
  await checkReduced();
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await p.getByRole("button", { name: "Notifications, 0 unread" }).click();
  await p.getByRole("switch", { name: "Reduce motion" }).check();
  await p.keyboard.press("Escape");
  await checkReduced();
});

test("supplementary content settles in, with a motion-free path", async (t) => {
  const p = await open(t, "#components");
  const check = async (selector) => {
    const target = p.locator(selector).first();
    await target.waitFor();
    const name = () =>
      target.evaluate((el) => getComputedStyle(el).animationName);
    assert.equal(await name(), "op-settle", selector);
    await p.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(await name(), "none", selector);
    // Pause during the lead-in to check contrast before the first motion frame.
    await target.evaluate((el) => {
      el.style.animationPlayState = "paused";
    });
    await p.emulateMedia({ reducedMotion: "no-preference" });
    assert.equal(
      await target.evaluate((el) => getComputedStyle(el).opacity),
      "1",
      selector,
    );
  };
  await p.getByRole("button", { name: "Mark ready" }).click();
  await check(".op-toast");
  await p.getByRole("button", { name: "Paper notes" }).click();
  await check(".op-popover");
  await p.keyboard.press("Escape");
  await p.locator(".op-chart summary").first().click();
  await check(".op-chart details[open] .op-scroll");
  await check(".op-message:last-child");
});
