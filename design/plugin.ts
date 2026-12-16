/// <reference types="@figma/plugin-typings" />
import tokens from "../src/tokens.json";
const family = "Overprint/";
async function install() {
  const existing = await figma.variables.getLocalVariableCollectionsAsync();
  if (existing.some((c) => c.name.startsWith(family)))
    throw Error("Overprint already exists. Use a blank design file.");
  const font = { family: "Geist", style: "Regular" };
  const mono = { family: "Geist Mono", style: "Regular" };
  await Promise.all([font, mono].map((f) => figma.loadFontAsync(f)));
  const scale = figma.variables.createVariableCollection(family + "Scale");
  for (const [k, values] of Object.entries(tokens.scale))
    values.forEach((v, i) => {
      figma.variables
        .createVariable(k + "/" + i, scale, "FLOAT")
        .setValueForMode(scale.defaultModeId, v);
    });
  for (const [i, size] of tokens.scale.type.entries()) {
    const style = figma.createTextStyle();
    style.name = family + "Type/" + i;
    style.fontName = i === 0 ? mono : font;
    style.fontSize = size;
  }
  const samples: ComponentNode[] = [];
  for (const [index, [key, theme]] of Object.entries(tokens.themes).entries()) {
    // Keep each palette usable in workspaces restricted to a single mode.
    const collection = figma.variables.createVariableCollection(family + key);
    const paints: Record<string, SolidPaint> = {};
    for (const [name, hex] of Object.entries(theme.colors)) {
      const [r, g, b] = hex
        .slice(1)
        .match(/../g)!
        .map((x) => parseInt(x, 16) / 255);
      const v = figma.variables.createVariable(
        "colour/" + name,
        collection,
        "COLOR",
      );
      v.setValueForMode(collection.defaultModeId, { r, g, b, a: 1 });
      paints[name] = figma.variables.setBoundVariableForPaint(
        { type: "SOLID", color: { r, g, b } },
        "color",
        v,
      );
    }
    for (const [row, name] of ["Button", "Badge", "Panel"].entries()) {
      const sample = figma.createComponent();
      sample.name = family + key + "/" + name;
      sample.x = index * 260;
      sample.y = row * 110;
      sample.resize(216, row === 2 ? 90 : tokens.scale.control[3]);
      sample.fills = [paints[["primary", "well", "panel"][row]]];
      sample.cornerRadius = 0;
      const text = figma.createText();
      text.fontName = row === 1 ? mono : font;
      text.fontSize = row === 1 ? 12 : 14;
      text.characters = ["Browse prints", "IN STOCK", "Paper · 240 gsm"][row];
      text.fills = [paints[row === 0 ? "on-primary" : "ink"]];
      sample.appendChild(text);
      text.x = tokens.scale.space[4];
      text.y =
        row === 2 ? tokens.scale.space[4] : (sample.height - text.height) / 2;
      samples.push(sample);
    }
  }
  figma.viewport.scrollAndZoomIntoView(samples);
}
install().then(
  () =>
    figma.closePlugin(
      "Created Overprint variables, type styles and sample components.",
    ),
  (err) => figma.closePlugin(String(err)),
);
