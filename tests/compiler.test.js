import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  compileTokens,
  compileSolid,
  contrast,
} from "../src/compiler/index.js";
import tokens from "../src/tokens.json" with { type: "json" };
test("token compilation leaves the TSX compiler unloaded", () => {
  const require = createRequire(import.meta.url);
  compileTokens();
  for (const name of [
    "@babel/core",
    "@babel/preset-typescript",
    "babel-preset-solid",
  ])
    assert.equal(require.cache[require.resolve(name)], undefined, name);
});

test("shipped themes compile deterministically", () => {
  assert.equal(compileTokens(), compileTokens(structuredClone(tokens)));
  assert.equal(contrast("#000000", "#ffffff"), 21);
});
test("custom scopes and actionable colour diagnostics", () => {
  const doc = structuredClone(tokens);
  doc.themes["overprint-lake"] = structuredClone(doc.themes["overprint-night"]);
  assert.match(compileTokens(doc), /\.overprint-lake\{/);
  doc.themes["overprint-mono"].colors.blue = "#001122";
  assert.throws(() => compileTokens(doc), /Chroma/);
  delete doc.themes["overprint-mono"];
  doc.themes["overprint-lake"].colors.ink =
    doc.themes["overprint-lake"].colors.paper;
  assert.throws(() => compileTokens(doc), /low contrast ink/);
  assert.throws(() => compileTokens({ ...tokens, scale: {} }), /scale space/);
});
test("Solid compiles reactive TSX to DOM instructions", () => {
  const js = compileSolid(
    "export const Count=(p:{n:number})=><span>{p.n}</span>",
  );
  assert.match(js, /solid-js\/web/);
  assert.doesNotMatch(js, /p:\{|React\.createElement/);
});

test("Night has explicit selection and chart inks, with scoped defaults for custom themes", () => {
  const doc = structuredClone(tokens);
  const night = doc.themes["overprint-night"].colors;
  assert.match(compileTokens(doc), /--op-cyan:#85cdc7/);
  assert.notEqual(night.primary, night.ink);
  assert.notEqual(night.selected, night.primary);
  delete doc.themes["overprint-pop"].colors.primary;
  assert.match(compileTokens(doc), /--op-primary:#1f1f1f/);
  night.selected = night["on-selected"];
  assert.throws(() => compileTokens(doc), /low contrast on-selected/);
});

test("control and measure scales compile from custom values or legacy palettes", () => {
  const legacy = structuredClone(tokens);
  delete legacy.scale.control;
  delete legacy.scale.measure;
  assert.equal(compileTokens(legacy), compileTokens());
  legacy.scale.control = [30, 34, 38, 42, 50];
  assert.match(compileTokens(legacy), /--op-control-3:42px/);
  legacy.scale.measure = [100, 100];
  assert.throws(() => compileTokens(legacy), /Invalid scale measure/);
});
