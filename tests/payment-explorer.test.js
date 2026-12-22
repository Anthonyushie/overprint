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
  const map = view.getByRole("group", { name: "Payment routes" });
  return {
    p,
    view,
    map,
    ticket: view.getByRole("table"),
    button: (name) => view.getByRole("button", { name, exact: true }),
    node: (name) => map.getByRole("button", { name: new RegExp("^" + name) }),
    row: (name) => view.locator(".op-trace").getByRole("button", { name }),
  };
}
const pay = "Pay 50,012 sats";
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
    const { p, view, map, ticket, button, node } = await open(t, width);
    const idle = {
      You: "idle",
      Harbour: "idle",
      Maple: "idle",
      Juniper: "idle",
      Kestrel: "idle",
      Bakery: "idle",
    };
    const wallet = view.getByText(/^Your wallet [\d,]+ sats/);
    await states(node, idle);
    assert.match(await wallet.innerText(), /195,000/);
    assert.match(await ticket.innerText(), /Harbour and Juniper\s+12\s/);
    assert.equal(await overflow(p), 0);

    await button(pay).click();
    const alert = view.getByRole("alert");
    assert.match(
      await alert.innerText(),
      /hop from Juniper to Bakery failed.*paid nothing.*another route for 19 sats/s,
    );
    await view.getByText(/cannot see that.*only learns/).waitFor();
    await map.getByText("Only 8k ready").waitFor();
    assert.match(await wallet.innerText(), /195,000/);
    assert.match(await ticket.innerText(), /Maple and Kestrel\s+19\s/);
    await states(node, { ...idle, Harbour: "done", Juniper: "failed" });
    assert.match(await node("Juniper").innerText(), /Failed/);
    assert.equal(await overflow(p), 0);

    await button("Try another route").click();
    await view
      .getByRole("status")
      .filter({ hasText: /Paid\..*50,000 sats.*failed attempt cost no fee/s })
      .waitFor();
    assert.equal(await alert.count(), 0);
    await view.getByRole("table", { name: /Receipt/ }).waitFor();
    assert.match(await ticket.innerText(), /Total\s+50,019 sats/);
    await view.getByText("Settled in 480 ms.").waitFor();
    assert.match(await wallet.innerText(), /144,981/);
    await states(node, {
      You: "done",
      Harbour: "idle",
      Maple: "done",
      Juniper: "failed",
      Kestrel: "done",
      Bakery: "done",
    });
    assert.equal(await overflow(p), 0);

    await button("Start again").click();
    await button(pay).waitFor();
    await states(node, idle);
    assert.match(await wallet.innerText(), /195,000/);
    assert.equal(await view.getByText(/Settled in/).count(), 0);
    assert.equal(await overflow(p), 0);
  });

  test(`playback ignores repeat presses and keeps keyboard focus at ${width}px`, async (t) => {
    const { p, view, map, button, node } = await open(
      t,
      width,
      "no-preference",
    );
    // Freeze time so only runFor moves the playback.
    await p.clock.install({ time: 0 });
    await p.clock.pauseAt(60_000);
    await button(pay).focus();
    await p.keyboard.press("Enter");
    const sending = button("Sending…");
    await sending.waitFor();
    assert.equal(await sending.getAttribute("aria-disabled"), "true");
    assert.equal(await sending.getAttribute("aria-busy"), "true");
    assert.ok(await focused(sending));
    await p.clock.runFor(1200);
    await states(node, { You: "running", Juniper: "running", Bakery: "idle" });
    const token = map.locator(".pay-token");
    assert.equal(await token.getAttribute("data-kind"), "payment");
    await view.getByText("50,012 sats on hold", { exact: true }).waitFor();
    await p.keyboard.press("Enter");
    await p.keyboard.press("Space");
    await sending.click({ force: true });
    // A restart would return Juniper to idle. A skip would load the next route.
    await states(node, { You: "running", Juniper: "running", Maple: "idle" });
    await p.clock.runFor(1200);
    await states(node, { You: "running", Juniper: "failed" });
    assert.equal(await token.getAttribute("data-kind"), "error");
    // The wallet stays unaware until the error arrives.
    await view.getByText(/Waiting for an answer/).waitFor();
    assert.equal(await view.getByRole("alert").count(), 0);
    await p.clock.runFor(1300);
    const retry = button("Try another route");
    await retry.waitFor();
    assert.ok(await focused(retry));
    assert.equal(await token.count(), 0);
    await p.keyboard.press("Space");
    await sending.waitFor();
    await p.clock.runFor(4100);
    assert.ok(await focused(button("Start again")));
    await p.keyboard.press("Enter");
    assert.ok(await focused(button(pay)));
    assert.equal(await overflow(p), 0);
  });

  test(`nodes, timing and hidden balances work by keyboard at ${width}px`, async (t) => {
    const { p, view, map, button, node, row } = await open(t, width);
    await view.getByText("Hop timing").press("Enter");
    await view.getByText("No spans recorded.").waitFor();
    await button(pay).press("Enter");
    assert.equal(await pressed(node("You")), "true");
    assert.equal(await pressed(row(/Error returns to You/)), "true");
    assert.equal(
      await row(/Juniper → Bakery/).getAttribute("data-state"),
      "failed",
    );

    await row(/Harbour → Juniper/).press("Enter");
    assert.equal(await pressed(node("Juniper")), "true");
    assert.equal(await pressed(node("You")), "false");
    await view.getByText(/Juniper quotes 7 sats.*earned nothing/).waitFor();
    await node("Harbour").press("Space");
    assert.equal(await pressed(row(/You → Harbour/)), "true");
    // Maple belongs to the other route, so the text explains the gap.
    await node("Maple").press("Enter");
    await view.getByText(/Maple is not on this route/).waitFor();

    const reveal = view.getByRole("switch", { name: "Show hidden balances" });
    await reveal.press("Space");
    assert.equal(await reveal.isChecked(), false);
    assert.equal(await map.getByText("Hidden").count(), 3);
    await map.getByText("Hop failed").waitFor();
    await map.getByText("120k ready").waitFor();
    assert.equal(await map.getByText(/8k/).count(), 0);
    assert.equal(await view.getByText(/too little outbound/).count(), 0);

    // Maple is on the next route, so the selection carries over.
    await button("Try another route").press("Enter");
    assert.equal(await pressed(row(/You → Maple/)), "true");
    assert.equal(await view.getByText(/is not on this route/).count(), 0);
    assert.equal(await overflow(p), 0);
  });
}

test("the pay button stays on screen beside the route on a phone", async (t) => {
  const { p, map, button } = await open(t, 390);
  await map.evaluate((e) => e.scrollIntoView({ block: "center" }));
  const box = await button(pay).boundingBox();
  assert.ok(box.y >= 0 && box.y + box.height <= 860, JSON.stringify(box));
  await button(pay).click();
  await map.getByText("Only 8k ready").waitFor();
  assert.equal(await overflow(p), 0);
});
