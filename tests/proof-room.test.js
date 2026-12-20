import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { preview } from "../tools/preview.js";

let server, url, browser;
before(async () => {
  ({ server, url } = await preview());
  browser = process.env.WEBKIT_PATH
    ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH })
    : await chromium.launch({ channel: "chromium" });
});
after(async () => {
  await browser?.close();
  server?.close();
});

async function room(t, width = 320, route = "?theme=night#proof") {
  const p = await browser.newPage({
    viewport: { width, height: 768 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  t.after(() => p.close());
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  t.after(() => assert.deepEqual(errors, []));
  p.setDefaultTimeout(6000);
  await p.goto(url + route);
  await p.locator("h1").waitFor();
  return {
    p,
    button: (name) => p.getByRole("button", { name, exact: true }),
    draft: p.getByRole("textbox", { name: "Message Folio" }),
  };
}

test("sample selection links count, share, rank and interval views", async (t) => {
  const { p, button } = await room(t);
  const slider = p.getByRole("slider", { name: "Daily run sample" });
  await slider.waitFor();
  assert.match(
    await slider.getAttribute("aria-valuetext"),
    /Jun 28, 210 sheets/,
  );
  await slider.press("Home");
  assert.match(await p.locator(".op-ranks figcaption").innerText(), /Jun 1/);
  assert.match(
    await p.locator(".proof-context").innerText(),
    /Jun 1 · 86 sheets/,
  );
  await button("14 days").tap();
  assert.equal(await slider.getAttribute("max"), "13");
  assert.match(await slider.getAttribute("aria-valuetext"), /Jun 15/);
  assert.match(await p.locator(".proof-context").innerText(), /Jun 15 ·/);
  await button("Share").tap();
  assert.match(await slider.getAttribute("aria-valuetext"), /%/);
  const legend = p.locator(".op-series button").first();
  await legend.tap();
  assert.equal(await legend.getAttribute("aria-pressed"), "true");
  assert.ok(
    (await p.locator(".op-composition rect[opacity='0.24']").count()) > 0,
  );
  await legend.tap();
  await slider.tap({ position: { x: 8, y: 60 } });
  assert.equal(await slider.inputValue(), "0");
  const colours = await p.evaluate(() =>
    [...document.querySelectorAll(".op-ranks li")].map((item) => {
      const name = item.querySelector("span:nth-child(2)").textContent;
      const key = Array.from(
        document.querySelectorAll(".op-series button"),
      ).find((b) => b.textContent.includes(name));
      return (
        getComputedStyle(item.querySelector(".op-track b")).backgroundColor ===
        getComputedStyle(key.querySelector("i")).backgroundColor
      );
    }),
  );
  assert.deepEqual(colours, [true, true, true, true]);
  const table = p.locator(".op-composition table");
  assert.equal(await table.count(), 0);
  await p.locator(".op-composition summary").tap();
  await table.waitFor();
  assert.equal(await table.locator("tbody tr").count(), 14);
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    320,
  );
});

test("composer guards blank and composing input, cancels without losing a new draft", async (t) => {
  const { p, button, draft } = await room(t, 390);
  await button("Ask Folio").tap();
  assert.ok(await draft.evaluate((el) => document.activeElement === el));
  await draft.fill("   ");
  assert.ok(await button("Send").isDisabled());
  await draft.fill("<b>Compare</b>");
  await draft.dispatchEvent("keydown", { key: "Enter", isComposing: true });
  assert.equal(await draft.inputValue(), "<b>Compare</b>");
  await draft.press("Shift+Enter");
  assert.ok((await draft.inputValue()).includes("\n"));
  await draft.press("Enter");
  await button("Stop").waitFor();
  await draft.fill("Follow up");
  await button("Stop").tap();
  assert.equal(await draft.inputValue(), "Follow up");
  assert.equal(await p.locator(".op-message p b").count(), 0);
  assert.equal(
    await p.locator(".op-tool").getAttribute("data-state"),
    "stopped",
  );
  await draft.press("Enter");
  await p.locator('.op-tool[data-state="done"]').waitFor();
  assert.match(await p.getByRole("log").innerText(), /210 sheets/);
});

test("approval keeps the requested sample and a declined proof never saves", async (t) => {
  const { p, button, draft } = await room(t);
  await button("Save proof").tap();
  assert.equal(await draft.inputValue(), "Save proof");
  await button("Send").tap();
  await button("Approve once").waitFor();
  await p.getByRole("slider").press("Home");
  await button("Approve once").tap();
  await p.getByText("Saved drafts (1)", { exact: true }).tap();
  assert.match(await p.locator(".proof-assistant ol").innerText(), /Jun 28/);
  await button("Save proof").tap();
  await button("Send").tap();
  await button("Decline").tap();
  assert.equal(await p.locator(".proof-assistant ol li").count(), 1);
  assert.match(await p.getByRole("log").innerText(), /Declined/);
  await p.locator(".op-tool summary").tap();
  assert.match(await p.locator(".op-tool dd").first().innerText(), /Jun 1/);
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    320,
  );
});

test("tool retry recovers and the seven component examples remain discoverable", async (t) => {
  const { p, button } = await room(t, 390, "?theme=mono&layout=press#proof");
  await button("Check stock").tap();
  await button("Send").tap();
  await button("Retry").tap();
  await p.locator('.op-tool[data-state="done"]').waitFor();
  assert.match(await p.getByRole("log").innerText(), /Stock confirmed/);
  for (const [group, count] of [
    ["charts", 3],
    ["conversation", 4],
  ]) {
    await p.goto(url + "?group=" + group + "#components");
    await p.locator(".example").first().waitFor();
    assert.equal(await p.locator(".example").count(), count);
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      390,
    );
  }
});

test("expanding a period restores the native slider to the announced last sample", async (t) => {
  const { p, button } = await room(t, 390);
  for (const [route, small, large, max] of [
    ["proof", "14 days", "28 days", 27],
    ["admin", "7D", "30D", 29],
  ]) {
    await p.goto(url + "#" + route);
    const slider = p.getByRole("slider");
    for (let round = 0; round < 2; round++) {
      await button(small).tap();
      await button(large).tap();
      assert.equal(await slider.inputValue(), String(max), route);
      await slider.press("ArrowLeft");
      assert.equal(await slider.inputValue(), String(max - 1));
      await slider.press("End");
    }
  }
});
test("phone legend keeps all four labels in aligned pairs in both modes", async (t) => {
  const { p, button } = await room(t);
  for (const w of [320, 390, 430]) {
    await p.setViewportSize({ width: w, height: 750 });
    for (const mode of ["Counts", "Share"]) {
      await button(mode).tap();
      const boxes = await p
        .locator(".op-series button")
        .evaluateAll((buttons) =>
          buttons.map((b) => {
            const { top, left } = b.getBoundingClientRect();
            return {
              top,
              left,
              right: b.querySelector("b").getBoundingClientRect().right,
              fit: b.scrollWidth <= b.clientWidth + 1,
            };
          }),
        );
      const [a, b, c, d] = boxes;
      assert.equal(boxes.length, 4);
      assert.ok(boxes.every((x) => x.fit));
      assert.equal(a.top, b.top);
      assert.equal(c.top, d.top);
      assert.ok(c.top > a.top);
      assert.equal(a.left, c.left);
      assert.equal(b.left, d.left);
      assert.equal(a.right, c.right);
      assert.equal(b.right, d.right);
    }
  }
});

test("trend markers keep their shape and follow the selected reading across resizes", async (t) => {
  const { p } = await room(t, 390, "#admin");
  const slider = p.getByRole("slider", { name: "Sheets sample" });
  await slider.press("Home");
  for (const width of [320, 1440]) {
    await p.setViewportSize({ width, height: 840 });
    for (const key of ["Home", "ArrowRight", "End"]) {
      await slider.press(key);
      const points = await p
        .locator(".chart-panel .op-graph")
        .evaluate((graph) => {
          const svg = graph.querySelector("svg").getBoundingClientRect();
          const fraction =
            Number(graph.querySelector("input").value) /
            Number(graph.querySelector("input").max);
          return Array.from(graph.querySelectorAll("circle, rect"), (mark) => {
            const box = mark.getBoundingClientRect();
            return {
              size: box.width,
              height: box.height,
              offset:
                box.x +
                box.width / 2 -
                (svg.x + svg.width * (0.01 + 0.98 * fraction)),
            };
          });
        });
      assert.equal(points.length, 2);
      for (const point of points) {
        assert.ok(point.size >= 5);
        assert.ok(Math.abs(point.size - point.height) < 1);
        assert.ok(Math.abs(point.offset) < 1);
      }
    }
  }
});

test("interior date labels sit under their readings in line, bar and stack views", async (t) => {
  const { p, button } = await room(t, 1440, "#admin");
  for (const mode of ["Line", "Bars", "Counts"]) {
    if (mode === "Counts") await p.goto(url + "#proof");
    await button(mode).click();
    const chart = p.locator(".op-graph");
    const tick = chart.locator(".op-ticks span").nth(1);
    const date = await tick.innerText();
    const slider = chart.getByRole("slider");
    await slider.press("Home");
    const selectedDate = async () =>
      (await slider.getAttribute("aria-valuetext")).split(/[·,]/, 1)[0].trim();
    const max = Number(await slider.getAttribute("max"));
    for (let i = 0; i < max && (await selectedDate()) !== date; i++)
      await slider.press("ArrowRight");
    assert.equal(await selectedDate(), date);
    const x = async (locator) => {
      const box = await locator.boundingBox();
      return box.x + box.width / 2;
    };
    const sample = chart.locator(
      mode === "Counts"
        ? "line[y1='0'][y2='100%']"
        : mode === "Bars"
          ? ".op-column[opacity='1']"
          : "circle",
    );
    assert.ok(Math.abs((await x(sample)) - (await x(tick))) < 1, mode);
  }
});

test("the initial assistant shares the chart row without stretching the input into its dates", async (t) => {
  const { p } = await room(t, 1240);
  await p.evaluate(() => document.fonts.ready);
  for (const width of [1221, 1320, 1440, 1920]) {
    await p.setViewportSize({ width, height: 940 });
    const bounds = await p.evaluate(() => {
      const at = (s) => document.querySelector(s).getBoundingClientRect();
      return {
        chart: at(".proof-volume").bottom,
        assistant: at(".proof-assistant").bottom,
        selection: at(".op-graph input").bottom,
        plot: at(".op-graph > svg").bottom,
        dates: at(".op-ticks").top,
        prompts: Array.from(
          document.querySelectorAll(".op-composer .op-row button"),
          (b) => b.getBoundingClientRect().top,
        ),
      };
    });
    assert.equal(bounds.chart, bounds.assistant);
    assert.ok(Math.abs(bounds.selection - bounds.plot) < 1);
    assert.ok(bounds.selection <= bounds.dates);
    assert.equal(new Set(bounds.prompts).size, 1);
  }
});

test("phone tables keep the sample, column and total together while scrolling", async (t) => {
  const { p } = await room(t);
  await p.locator(".op-composition summary").tap();
  await p.evaluate(() => document.fonts.ready);
  const view = p.locator(".op-composition .op-scroll");
  const geometry = await view.evaluate((el) => {
    const last = el.querySelector("tbody tr:last-child");
    const name = last.querySelector('th[scope="row"]');
    const total = last.lastElementChild;
    const label = el.querySelector("thead th:last-child");
    el.scrollTo(el.scrollWidth, el.scrollHeight);
    const box = el.getBoundingClientRect();
    const lines = [...el.querySelectorAll("tbody :is(th,td)")].map((cell) => {
      const range = document.createRange();
      range.selectNodeContents(cell);
      return range.getClientRects().length;
    });
    return {
      scrolled: el.scrollLeft > 0 && el.scrollTop > 0,
      keyOffset: name.getBoundingClientRect().left - box.left,
      headerOffset: label.getBoundingClientRect().top - box.top,
      endOffset: box.right - total.getBoundingClientRect().right,
      lines: Math.max(...lines),
      total: total.textContent,
      heading: label.textContent,
      date: name.textContent,
    };
  });
  assert.equal(geometry.scrolled, true);
  assert.ok(Math.abs(geometry.keyOffset) <= 1);
  assert.ok(Math.abs(geometry.headerOffset) <= 1);
  assert.ok(Math.abs(geometry.endOffset) <= 1);
  assert.equal(geometry.lines, 1);
  assert.equal(geometry.heading, "Total");
  assert.equal(geometry.date, "Jun 28");
  assert.equal(geometry.total, "210");
});

test("Table names rows, aligns quantities and distinguishes zero, missing and empty", async (t) => {
  const { p } = await room(t, 390, "?group=data#components");
  const table = p.getByRole("table", { name: "Paper supply · sheets" });
  await table.waitFor();
  assert.equal(await table.getByRole("rowheader").count(), 4);
  assert.deepEqual(
    await table.getByRole("row").last().getByRole("cell").allTextContents(),
    ["—", "80", "Unknown"],
  );
  assert.equal(
    await table.getByRole("cell", { name: "0", exact: true }).count(),
    1,
  );
  assert.ok(
    await table
      .locator("td, thead th:not(:first-child)")
      .evaluateAll((cells) =>
        cells.every((cell) => getComputedStyle(cell).textAlign === "end"),
      ),
  );
  await p.getByRole("switch", { name: "Show empty results" }).tap();
  assert.equal(await table.getByRole("cell").getAttribute("colspan"), "4");
  assert.match(await table.innerText(), /No stock matches/);
});
