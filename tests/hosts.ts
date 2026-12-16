import { createElement } from "react";
import { h } from "vue";
import * as ReactUI from "@vincentkoc/overprint/react";
import * as VueUI from "@vincentkoc/overprint/vue";

const graph = {
  label: "Example",
  nodes: [{ id: "a", label: "Brief" }],
  edges: [],
  onChange: (id: string) => id,
};
createElement(
  ReactUI.Surface,
  { theme: "overprint-mono" },
  createElement(ReactUI.NetworkGraph, graph),
);
h(VueUI.Surface, { theme: "overprint-pop" }, () =>
  h(VueUI.NetworkGraph, graph),
);
