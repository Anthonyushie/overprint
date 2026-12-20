import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "../tools/preview.js";

function near(actual, expected, what) {
  assert.ok(
    Math.abs(actual - expected) <= 1,
    what + " • " + actual + " vs " + expected,
  );
}

test("shared alignment guides across themes, layouts and densities", async (t) => {
  const { server, url } = await preview();
  t.after(() => server.close());
  const b = await chromium.launch({ channel: "chromium" });
  t.after(() => b.close());
  const p = await b.newPage({ reducedMotion: "reduce" });
  for (const [layout, theme] of [
    ["cards", "ink"],
    ["press", "ink"],
    ["cards", "pop"],
    ["cards", "mono"],
    ["cards", "night"],
    ["press", "night"],
    ["press", "mono"],
    ["press", "pop"],
  ]) {
    await p.goto(url + "?layout=" + layout + "&theme=" + theme + "#admin");
    await p.locator(".metrics").waitFor();
    await p.evaluate(() => document.fonts.ready);
    for (const density of ["comfortable", "compact"]) {
      const compact = density === "compact";
      await p.getByRole("switch", { name: "Compact" }).setChecked(compact);
      for (const width of [2560, 1440, 1024, 390, 320]) {
        await p.setViewportSize({ width, height: 900 });
        const label = [theme, layout, density, width].join(" ");
        const g = await p.evaluate(() => {
          function rect(e) {
            const {
              x,
              y,
              width: w,
              height: h,
              right: r,
              bottom: b,
            } = e.getBoundingClientRect();
            return { x, y, w, h, r, b, cy: y + h / 2 };
          }
          const box = (s) => rect(document.querySelector(s));
          function textRect(e) {
            const range = document.createRange();
            range.selectNodeContents(e);
            return rect(range);
          }
          function textEnd(e) {
            const range = document.createRange();
            range.selectNodeContents(e);
            return range.getBoundingClientRect().right;
          }
          const all = (s) => Array.from(document.querySelectorAll(s), rect);
          return {
            extent: document.documentElement.scrollWidth,
            title: box("h1"),
            tools: box(".crumb"),
            right: box(".view-options"),
            metrics: box(".metrics"),
            items: all(".stat"),
            values: all(".stat strong"),
            sparks: all(".stat .op-spark"),
            actions: box(".page-title .op-button"),
            band: box(".period-select .band"),
            toolbar: all(
              ".tools .launch, .tools .layout-choice,.tools .themes,.tools .op-check",
            ),
            filters: all(".queue .filters > *"),
            check: box(".queue th input"),
            jobHeading: box(".queue h2"),
            numberEnds: Array.from(
              document.querySelectorAll(".queue td.op-number"),
              textEnd,
            ),
            sortEnd: box(".queue th.op-number button").r,
            chart: box(".chart-panel"),
            status: box(".breakdown"),
            chartTitle: textRect(document.querySelector(".chart-panel h2")),
            statusTitle: textRect(document.querySelector(".breakdown h2")),
            plot: box(".op-graph"),
            stroke: box(".op-graph > svg"),
            slider: box(".op-graph input"),
            scale: box(".op-scale"),
            details: box(".chart-panel details"),
            inset: parseFloat(
              getComputedStyle(document.querySelector(".chart-panel"))
                .paddingBottom,
            ),
            ticks: box(".op-ticks"),
            readout: box(".op-reading"),
            key: box(".chart-key"),
          };
        });
        near(g.extent, width, label);
        near(g.tools.x, g.metrics.x, label + " start");
        near(g.right.r, g.metrics.r, label + " end");
        near(g.title.x, g.metrics.x, label + " title");
        if (width > 780)
          near(g.title.cy, g.actions.cy, label + " title actions");
        const utility = width <= 780 ? 40 : compact ? 32 : 36;
        for (const item of g.toolbar) near(item.h, utility, label + " toolbar");
        near(g.actions.h, g.band.h, label + " action row");
        near(
          g.actions.h,
          width <= 780 ? 40 : compact ? 32 : layout === "press" ? 36 : 44,
          label + " primary",
        );
        for (const item of g.filters) near(item.h, utility, label + " filters");
        near(g.jobHeading.x, g.check.x, label + " selection column");
        assert.ok(g.numberEnds.length >= 2);
        for (const end of g.numberEnds)
          near(end, g.sortEnd, label + " numeric column");
        if (width >= 1200)
          near(g.status.x, g.items[3].x, label + " fourth column");
        if (width >= 1110 || (width > 780 && layout === "cards"))
          near(g.statusTitle.cy, g.chartTitle.cy, label + " chart headings");
        for (const [i, v] of g.values.entries()) {
          const spark = g.sparks[i];
          if (width > 780) near(v.cy, g.values[0].cy, label + " number row");
          if (width > 365) {
            near(v.cy, spark.cy, label + " spark");
            assert.ok(v.r <= spark.x, label + " number hits spark");
          }
        }
        near(g.stroke.h, g.scale.h, label + " vertical scale");
        near(g.stroke.h, g.slider.h, label + " active area");
        near(g.stroke.y, g.slider.y, label + " active origin");
        assert.ok(g.stroke.b <= g.ticks.y + 1, label + " ticks inside plot");
        if (layout === "cards")
          near(g.chart.b - g.details.b, g.inset + 1, label + " chart footer");
        near(g.plot.x, g.ticks.x, label + " axis");
        near(g.plot.r, g.ticks.r, label + " ticks");
        if (width >= 1200) {
          near(g.readout.cy, g.key.cy, label + " chart legend");
          assert.ok(g.key.r < g.readout.x, label + " legend hits reading");
        }
      }
    }
  }
});

test("example covers, navigation and footers share the same page edges", async (t) => {
  const { server, url } = await preview();
  t.after(() => server.close());
  const b = await chromium.launch({ channel: "chromium" });
  t.after(() => b.close());
  const p = await b.newPage({ reducedMotion: "reduce" });
  for (const [route, selector] of [
    ["showcase", ".cover-text"],
    ["records", ".listening section"],
    ["workshops", ".studio > div"],
  ]) {
    await p.goto(url + "#" + route);
    await p.locator(selector).waitFor();
    await p.evaluate(() => document.fonts.ready);
    for (const width of [320, 390, 1440, 2560]) {
      await p.setViewportSize({ width, height: 850 });
      const { edges, inset, action, theme } = await p.evaluate((s) => {
        const copy = document.querySelector(s);
        const rect = (e) => e.getBoundingClientRect();
        return {
          edges: [
            ...document.querySelectorAll(".head,.example-bar,footer"),
            copy.parentElement,
          ].map((el) => [rect(el).left, rect(el).right]),
          inset: rect(copy.querySelector("h1")).left - rect(copy).left,
          action: copy.querySelector(".op-button")?.getBoundingClientRect()
            .height,
          theme: rect(document.querySelector(".head .themes")).height,
        };
      }, selector);
      assert.equal(edges.length, 4);
      const x = Math.max(16, (width - 1240) / 2);
      for (const [left, right] of edges) {
        near(left, x, route + " start");
        near(right, width - x, route + " end");
      }
      near(inset, Math.max(24, Math.min(0.04 * width, 64)), route + " copy");
      near(theme, width <= 740 ? 40 : 44, route + " theme control");
      if (route !== "records") near(action, 52, route + " action");
    }
  }
});

test("narrow reflow and pinch zoom keep the workspace keyboard operable", async (t) => {
  const { server, url } = await preview();
  t.after(() => server.close());
  const browser = await chromium.launch({ channel: "chromium" });
  t.after(() => browser.close());
  const p = await browser.newPage({
    reducedMotion: "reduce",
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(5000);
  const cdp = await p.context().newCDPSession(p);
  for (const layout of ["cards", "press"]) {
    // A 1280px layout at 200% and 400% has 640 and 320 CSS pixels available.
    for (const width of [640, 320]) {
      await p.setViewportSize({ width, height: 568 });
      await p.goto(
        url + "?theme=night&layout=" + layout + "&width=" + width + "#admin",
      );
      const create = p.getByRole("button", { name: "New job", exact: true });
      await create.waitFor();
      await p.evaluate(() => document.fonts.ready);
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
      await p.keyboard.press("Tab");
      assert.equal(
        await p.evaluate(() => document.activeElement.textContent.trim()),
        "Skip to content",
        layout + " " + width,
      );
      await p.keyboard.press("Enter");
      assert.equal(await p.evaluate(() => document.activeElement.id), "main");
      await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 });
      await p.waitForFunction(() => visualViewport.scale === 2);
      await p.keyboard.press("Control+k");
      const dialog = p.locator("dialog[open]");
      await dialog.waitFor();
      assert.ok(
        await dialog.evaluate((e) => e.contains(document.activeElement)),
      );
      await p.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 });
      await create.tap();
      await dialog.waitFor();
      assert.ok(
        await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
      await p.keyboard.press("Escape");
      assert.ok(await create.evaluate((e) => e === document.activeElement));
    }
  }
});

test("kitchen sink keeps its guides across short and scrolling groups", async (t) => {
  const { server, url } = await preview();
  t.after(() => server.close());
  // Headless Chromium normally hides the gutter that appears on long pages.
  const b = await chromium.launch({
    channel: "chromium",
    ignoreDefaultArgs: ["--hide-scrollbars"],
  });
  t.after(() => b.close());
  const p = await b.newPage({ reducedMotion: "reduce" });
  const groups = p.getByRole("group", { name: "Component groups" });
  async function guides(name, direct) {
    const button = groups.getByRole("button", { name, exact: true });
    if (direct) {
      await p.goto(url + "?group=" + name.toLowerCase() + "#components");
      await groups.waitFor();
      await p.addStyleTag({
        content: "html::-webkit-scrollbar { width: 17px }",
      });
      await p.evaluate(() => document.fonts.ready);
    } else {
      await button.click();
    }
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    return p.evaluate(() => {
      const boxes = {};
      for (const selector of [
        ".view-options",
        "h1",
        ".kit-filter input",
        ".kit-filter [role=status]",
        ".kit-groups",
        ".example .op-panel",
        ".kit-code",
      ]) {
        const { x, y, width } = document
          .querySelector(selector)
          .getBoundingClientRect();
        boxes[selector] = { x, y, width };
      }
      for (const button of document.querySelectorAll(".kit-groups button")) {
        const { x, y } = button.getBoundingClientRect();
        boxes[button.textContent] = { x, y };
      }
      return {
        boxes,
        scrolls: document.documentElement.scrollHeight > innerHeight,
      };
    });
  }
  await p.goto(url + "#components");
  for (const compact of [false, true]) {
    await p.getByRole("switch", { name: "Compact" }).setChecked(compact);
    for (const width of [1440, 1140, 740, 620, 390, 320]) {
      await p.setViewportSize({ width, height: 950 });
      const baseline = await guides("Layout", true);
      for (const [name, direct] of [
        ["Foundations", true],
        ["Layout", false],
        ["Foundations", false],
        ["All", false],
      ]) {
        const state = await guides(name, direct);
        if (width === 1440) assert.equal(state.scrolls, name !== "Foundations");
        for (const [key, box] of Object.entries(baseline.boxes)) {
          for (const [edge, value] of Object.entries(box)) {
            near(
              state.boxes[key][edge],
              value,
              [width, compact, name, direct, key, edge].join(" "),
            );
          }
        }
      }
    }
  }
});

test("batch actions preserve the queue and return focus even when the last result leaves", async (t) => {
  const { server, url } = await preview();
  t.after(() => server.close());
  const browser = await chromium.launch({ channel: "chromium" });
  t.after(() => browser.close());
  const p = await browser.newPage({ reducedMotion: "reduce" });
  const select = p.getByLabel("Select page");
  const first = p.getByLabel(/^Select job /).first();
  const search = p.getByLabel("Search jobs");
  const status = p.getByLabel("Filter by status");
  for (const layout of ["cards", "press"]) {
    await p.goto(url + "?layout=" + layout + "#jobs");
    await select.waitFor();
    await p.evaluate(() => document.fonts.ready);
    for (const width of [1440, 860, 390, 320]) {
      await p.setViewportSize({ width, height: 900 });
      const start = await first.boundingBox();
      assert.equal(
        (await search.boundingBox()).y,
        (await status.boundingBox()).y,
      );
      await first.check();
      assert.deepEqual(await first.boundingBox(), start);
      await p.getByRole("button", { name: "Cancel" }).click();
      assert.ok(await select.evaluate((e) => e === document.activeElement));
      assert.deepEqual(await first.boundingBox(), start);
    }
    await status.selectOption("Printing");
    await search.fill("#4349");
    await select.check();
    await p.getByLabel("Move selected jobs to").selectOption("Complete");
    await p.getByRole("button", { name: "Apply" }).click();
    assert.equal(await first.count(), 0);
    assert.ok(await search.evaluate((e) => e === document.activeElement));
  }
});

test("job headings sort the full result set and expose one active direction", async (t) => {
  const { server, url } = await preview();
  t.after(() => server.close());
  const b = await chromium.launch({ channel: "chromium" });
  t.after(() => b.close());
  const p = await b.newPage({ reducedMotion: "reduce" });
  await p.goto(url + "#jobs");
  const queue = p.locator(".queue");
  const active = queue.locator("th[aria-sort]");
  const first = queue.locator("tbody tr").first();
  for (const [name, initial, other] of [
    ["Job", "#4100", "#4349"],
    ["Booked", "12 Jun", "14 Apr"],
    ["Paper", "Cotton 300", "Linen 250"],
    ["Status", "Queued", "Complete"],
    ["Sheets", "750", "150"],
  ]) {
    const control = queue.getByRole("button", { name, exact: true });
    const ascending = ["Job", "Paper", "Status"].includes(name);
    for (const [value, up] of [
      [initial, ascending],
      [other, !ascending],
    ]) {
      await control.click();
      assert.equal(await active.innerText(), name);
      assert.equal(
        await active.getAttribute("aria-sort"),
        up ? "ascending" : "descending",
      );
      assert.ok((await first.innerText()).includes(value), name + " " + value);
    }
  }
});
