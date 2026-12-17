import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "../tools/preview.js";
test("notifications reflect real actions, keep read state and preserve the activity log", async (t) => {
  const { server, url } = await preview();
  t.after(() => server.close());
  const browser = await chromium.launch({ channel: "chromium" });
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(5000);
  const button = (name) => page.getByRole("button", { name, exact: true });
  // Simulate permission choices in the page, without requesting host permission.
  await page.addInitScript(() => {
    window.alerts = [];
    window.requests = 0;
    window.Notification = class {
      static permission = "default";
      static async requestPermission() {
        window.requests++;
        return (this.permission = window.requests === 1 ? "denied" : "granted");
      }
      constructor(title, options) {
        window.alerts.push({ title, ...options });
      }
    };
  });
  await page.goto(url + "#stock");
  await button("Notifications, 0 unread").click();
  const dialog = page.getByRole("dialog", { name: "Notifications" });
  await dialog.getByText("No notifications yet.").waitFor();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const reduced = dialog.getByRole("switch", { name: "Reduce motion" });
  const transition = () =>
    reduced.evaluate(
      (el) => getComputedStyle(el, "::before").transitionDuration,
    );
  assert.notEqual(await transition(), "0s");
  await reduced.check();
  assert.equal(await transition(), "0s");
  await page.reload();
  await button("Notifications, 0 unread").click();
  assert.ok(await reduced.isChecked());
  assert.equal(await transition(), "0s");
  await reduced.uncheck();
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await transition(), "0s");
  const alerts = dialog.getByRole("switch", { name: "Desktop alerts" });
  assert.equal(await page.evaluate(() => window.requests), 0);
  await alerts.click();
  await dialog.getByText(/Permission not granted/).waitFor();
  assert.equal(await alerts.isChecked(), false);
  await page.evaluate(() => (Notification.permission = "default"));
  await alerts.click();
  await dialog.getByText(/Desktop alerts on/).waitFor();
  assert.ok(await alerts.isChecked());
  await page.keyboard.press("Escape");
  await button("Receive 500 sheets").first().click();
  assert.deepEqual(await page.evaluate(() => window.alerts), [
    {
      title: "Overprint",
      body: "A studio update is ready in your inbox.",
      tag: "overprint-studio",
    },
  ]);
  await button("Notifications, 1 unread").click();
  await alerts.click();
  assert.equal(await alerts.isChecked(), false);
  assert.match(await dialog.getByRole("listitem").innerText(), /Received 500/);
  await button("Mark all read").click();
  await page.keyboard.press("Escape");
  await button("Notifications, 0 unread").click();
  await button("Clear all").click();
  assert.equal(await dialog.getByRole("listitem").count(), 0);
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Activity" }).click();
  const activity = page.getByRole("list", { name: "Recent activity" });
  assert.match(
    await activity.getByRole("listitem").first().innerText(),
    /Received 500 sheets of Cotton 300/,
  );
});
