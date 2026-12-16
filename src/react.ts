import {
  createElement,
  useLayoutEffect,
  useRef,
  type ReactNode,
  type ReactElement,
  type ButtonHTMLAttributes,
} from "react";
import type { Component } from "solid-js";
import * as views from "./solid.js";
import { mount, surfaceProps, type SurfaceProps } from "./interop.js";

export function Surface(
  p: SurfaceProps & { children?: ReactNode },
): ReactElement {
  return createElement(
    "div",
    { className: "op", ...surfaceProps(p) },
    p.children,
  );
}
export function Button({
  tone,
  pending,
  children,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "primary" | "quiet" | "outline";
  pending?: boolean;
}): ReactElement {
  return createElement(
    "button",
    {
      type: "button",
      ...props,
      className: ["op-button", className].filter(Boolean).join(" "),
      "data-tone": tone,
      disabled: props.disabled || pending,
      "aria-busy": pending,
    },
    pending ? "Working…" : children,
  );
}
function adapt<P extends object>(view: Component<P>) {
  return function OverprintView(props: P): ReactElement {
    const host = useRef<HTMLDivElement>(null);
    const client = useRef<ReturnType<typeof mount<P>> | null>(null);
    useLayoutEffect(() => {
      if (client.current) client.current.update(props);
      else client.current = mount(host.current!, view, props);
    });
    useLayoutEffect(
      () => () => {
        client.current?.dispose();
        client.current = null;
      },
      [],
    );
    return createElement("div", { ref: host });
  };
}
export const NetworkGraph = adapt(views.NetworkGraph);
export const TraceWaterfall = adapt(views.TraceWaterfall);
export const ContextMeter = adapt(views.ContextMeter);
export const EvalMatrix = adapt(views.EvalMatrix);
