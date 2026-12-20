import {
  defineComponent,
  h,
  onBeforeUnmount,
  shallowRef,
  watchPostEffect,
} from "vue";
import type { Component } from "solid-js";
import * as views from "./solid.js";
import { mount, surfaceProps, type SurfaceProps } from "./interop.js";
export const Surface = /* @__PURE__ */ defineComponent<SurfaceProps>(
  (props, { slots }) =>
    () =>
      h("div", { class: "op", ...surfaceProps(props) }, slots.default?.()),
  { props: ["theme", "density", "finish", "motion"] },
);
export const Button = /* @__PURE__ */ defineComponent({
  props: { tone: String, pending: Boolean, disabled: Boolean },
  setup(props, { slots }) {
    return () =>
      h(
        "button",
        {
          type: "button",
          class: "op-button",
          "data-tone": props.tone,
          disabled: props.disabled || props.pending,
          "aria-busy": props.pending,
        },
        slots.default?.(),
      );
  },
});
function adapt<P extends object>(view: Component<P>, keys: (keyof P)[]) {
  return defineComponent<P>(
    (props) => {
      const host = shallowRef<HTMLDivElement>();
      let client: ReturnType<typeof mount<P>> | undefined;
      watchPostEffect(() => {
        if (!host.value) return;
        const next = { ...props };
        if (client) client.update(next);
        else client = mount(host.value, view, next);
      });
      onBeforeUnmount(() => client?.dispose());
      return () => h("div", { ref: host });
    },
    { props: keys },
  );
}
export const NetworkGraph = /* @__PURE__ */ adapt(views.NetworkGraph, [
  "label",
  "nodes",
  "edges",
  "layout",
  "value",
  "onChange",
]);
export const TraceWaterfall = /* @__PURE__ */ adapt(views.TraceWaterfall, [
  "label",
  "spans",
  "value",
  "onChange",
  "elapsed",
]);
export const ContextMeter = /* @__PURE__ */ adapt(views.ContextMeter, [
  "label",
  "limit",
  "sections",
]);
export const EvalMatrix = /* @__PURE__ */ adapt(views.EvalMatrix, [
  "label",
  "rows",
  "columns",
  "value",
  "onChange",
]);
