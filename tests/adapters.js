import { build } from "esbuild";
import { chromium } from "playwright";
import assert from "node:assert/strict";

export async function checkHost(name, setup) {
  const bundle = await build({
    stdin: {
      contents: `import {Surface,Button,NetworkGraph,TraceWaterfall,ContextMeter,EvalMatrix} from "@vincentkoc/overprint/${name}"
 const spans=[{id:'a',label:'Read',start:0,duration:12},{id:'b',label:'Write',start:12,duration:31}]
 const edges=[{from:'a',to:'b'}]
 const items=(h,value,onChange)=>[
 h(Button,{onClick:()=>onChange('a')},'Restart'),
 h(NetworkGraph,{label:'Flow',nodes:spans,edges,value,onChange}),
 h(TraceWaterfall,{label:'Time',spans,value,onChange}),
 h(ContextMeter,{limit:100,label:'Budget',sections:[{label:'Output',tokens:value==='a'?20:40}]}),
 h(EvalMatrix,{label:'Scores',columns:['Pass'],rows:[{id:'a',label:'Case',scores:[1]}]})
 ]
 ${setup}`,
      resolveDir: process.cwd(),
    },
    define: {
      "process.env.NODE_ENV": '"development"',
      __VUE_OPTIONS_API__: "true",
      __VUE_PROD_DEVTOOLS__: "false",
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false",
    },
    bundle: true,
    platform: "browser",
    write: false,
    metafile: true,
  });
  const inputs = Object.keys(bundle.metafile.inputs);
  assert.ok(inputs.includes("dist/library/" + name + ".js"));
  assert.ok(
    !inputs.some((x) =>
      x.includes(
        name === "react" ? "node_modules/vue/" : "node_modules/react/",
      ),
    ),
  );
  const browser = await chromium.launch({ channel: "chromium" });
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(4000);
    await page.setContent("<main></main>");
    await page.addStyleTag({ path: "dist/library/overprint.css" });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const nodes = page.locator(".op-node");
    const first = await nodes.first().elementHandle();
    await nodes.nth(1).click();
    await page
      .locator(".op-span[aria-pressed=true]")
      .filter({ hasText: "Write" })
      .waitFor();
    await page.getByText("60 tokens remaining").waitFor();
    assert.ok(await first.evaluate((el) => el.isConnected));
    assert.equal(await page.locator(".op-score").innerText(), "100%");
    await page.getByRole("button", { name: "Restart" }).click();
    await page
      .locator(".op-node[aria-pressed=true]")
      .filter({ hasText: "Read" })
      .waitFor();
    await page.evaluate(() => window.cleanup());
    assert.equal(await nodes.count(), 0);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
