import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { preview } from "../tools/preview.js";

async function open(t, width, reducedMotion = "reduce") {
  const { server, url } = await preview();
  t.after(() => server.close());
  const b = process.env.WEBKIT_PATH
    ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH })
    : await chromium.launch({ channel: "chromium" });
  t.after(() => b.close());
  const p = await b.newPage({
    viewport: { width, height: 860 },
    reducedMotion,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  t.after(() => assert.deepEqual(errors, []));
  p.setDefaultTimeout(6000);
  await p.goto(url + "?group=workspace&theme=ink#components");
  const view = p.getByRole("region", { name: "Payment explorer", exact: true });
  await view.waitFor();
  await p.evaluate(() => document.fonts.ready);
  const graph = view.getByRole("group", { name: "Payment routes" });
  const trace = view.getByRole("figure").filter({ hasText: "timing" });
  return {
    p,
    view,
    trace,
    button: (name) => view.getByRole("button", { name, exact: true }),
    node: (name) => graph.locator(".op-node", { hasText: name }),
    row: (name) => trace.getByRole("button", { name }),
  };
}
const focused = (locator) =>
  locator.evaluate((e) => document.activeElement === e);
const pressed = (locator) => locator.getAttribute("aria-pressed");
async function states(node, expected) {
  for (const [name, state] of Object.entries(expected))
    assert.equal(await node(name).getAttribute("data-state"), state, name);
}
const overflow = (p) =>
  p.evaluate(() => document.documentElement.scrollWidth - innerWidth);

for (const width of [390, 1280]) {
  test(`a payment fails at Juniper, pays on retry and starts again at ${width}px`, async (t) => {
    const { p, view, trace, button, node, row } = await open(t, width);
    const idle = {
      You: "idle",
      Harbour: "idle",
      Maple: "idle",
      Juniper: "idle",
      Kestrel: "idle",
      Bakery: "idle",
    };
    await states(node, idle);
    await trace.getByText("No spans recorded.").waitFor();
    assert.equal(await view.getByText(/failed attempt cost no fee/).count(), 0);
    assert.equal(await overflow(p), 0);

    await button("Send payment").click();
    const alert = view.getByRole("alert");
    assert.match(
      await alert.innerText(),
      /hop from Juniper to Bakery failed.*paid nothing.*Try another route/s,
    );
    await view.getByText(/sender cannot see that balance/).waitFor();
    await view.getByText(/failed attempt cost no fee/).waitFor();
    await states(node, { ...idle, Harbour: "done", Juniper: "failed" });
    assert.equal(
      await row(/Juniper → Bakery/).getAttribute("data-state"),
      "failed",
    );
    assert.equal(await trace.locator('[data-state="failed"]').count(), 1);
    assert.equal(await overflow(p), 0);

    await button("Try another route").click();
    await view
      .getByRole("status")
      .filter({ hasText: /Paid\..*50,000 sats.*50,019 sats.*19 sats/s })
      .waitFor();
    assert.equal(await alert.count(), 0);
    await states(node, {
      You: "done",
      Harbour: "idle",
      Maple: "done",
      Juniper: "failed",
      Kestrel: "done",
      Bakery: "done",
    });
    await row(/Preimage returns to You/).waitFor();
    assert.equal(await trace.locator('[data-state="failed"]').count(), 0);
    assert.equal(await overflow(p), 0);

    await button("Start again").click();
    await button("Send payment").waitFor();
    await states(node, idle);
    await trace.getByText("No spans recorded.").waitFor();
    assert.equal(await overflow(p), 0);
  });

  test(`playback ignores repeat presses and keeps keyboard focus at ${width}px`, async (t) => {
    const { p, view, button, node } = await open(t, width, "no-preference");
    // Freeze time so only runFor moves the playback.
    await p.clock.install({ time: 0 });
    await p.clock.pauseAt(60_000);
    await button("Send payment").focus();
    await p.keyboard.press("Enter");
    const sending = button("Sending…");
    await sending.waitFor();
    assert.equal(await sending.getAttribute("aria-disabled"), "true");
    assert.equal(await sending.getAttribute("aria-busy"), "true");
    assert.ok(await focused(sending));
    await p.clock.runFor(700);
    await states(node, { You: "running", Juniper: "running", Bakery: "idle" });
    await p.keyboard.press("Enter");
    await p.keyboard.press("Space");
    await sending.click({ force: true });
    // A restart would return Juniper to idle. A skip would load the next route.
    await states(node, { You: "running", Juniper: "running", Maple: "idle" });
    await p.clock.runFor(700);
    await states(node, { You: "running", Juniper: "failed" });
    await view.getByText(/error is returning to You/).waitFor();
    await p.clock.runFor(1000);
    const retry = button("Try another route");
    await retry.waitFor();
    assert.ok(await focused(retry));
    await p.keyboard.press("Space");
    await sending.waitFor();
    await p.clock.runFor(2700);
    assert.ok(await focused(button("Start again")));
    await p.keyboard.press("Enter");
    assert.ok(await focused(button("Send payment")));
    assert.equal(await overflow(p), 0);
  });

  test(`nodes and trace rows share a selection by keyboard at ${width}px`, async (t) => {
    const { p, view, button, node, row } = await open(t, width);
    await button("Send payment").press("Enter");
    assert.equal(await pressed(node("You")), "true");
    assert.equal(await pressed(row(/Error returns to You/)), "true");

    await row(/Harbour → Juniper/).press("Enter");
    assert.equal(await pressed(node("Juniper")), "true");
    assert.equal(await pressed(node("You")), "false");
    await row(/Juniper → Bakery/).press("Space");
    assert.equal(await pressed(node("Bakery")), "true");
    await row(/Error returns to You/).press("Enter");
    assert.equal(await pressed(node("You")), "true");

    await node("You").press("ArrowRight");
    assert.ok(await focused(node("Harbour")));
    assert.equal(await pressed(row(/You → Harbour/)), "true");
    // Maple belongs to the other route, so the trace explains the gap.
    await node("Harbour").press("ArrowRight");
    await view.getByText(/Maple is not on this route/).waitFor();
    await node("Maple").press("ArrowRight");
    assert.equal(await pressed(row(/Harbour → Juniper/)), "true");
    assert.equal(await view.getByText(/is not on this route/).count(), 0);

    // Juniper has no hop on the next route, so selection returns to You.
    await button("Try another route").press("Enter");
    assert.equal(await pressed(node("You")), "true");
    assert.equal(await pressed(row(/Preimage returns to You/)), "true");
    await node("Kestrel").click();
    assert.equal(await pressed(row(/Maple → Kestrel/)), "true");
    assert.equal(await overflow(p), 0);
  });
}
