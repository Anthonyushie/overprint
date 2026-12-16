import { createComponent, createSignal, type Component } from "solid-js";
import { render } from "solid-js/web";
import type { Surface } from "./solid.js";
export type SurfaceProps = Omit<Parameters<typeof Surface>[0], "children">;
export function surfaceProps(p: SurfaceProps) {
  return {
    "data-theme": p.theme,
    "data-density": p.density,
    "data-finish": p.finish,
    "data-motion": p.motion,
  };
}
export function mount<P extends object>(
  element: HTMLDivElement,
  view: Component<P>,
  initial: P,
) {
  // Read through one signal so prop replacement keeps the same Solid owner, focus and zoom.
  const [read, set] = createSignal(initial);
  const props = new Proxy({} as P, {
    get: (_, key) => Reflect.get(read(), key),
  });
  const dispose = render(() => createComponent(view, props), element);
  return { update: (next: P) => set(() => next), dispose };
}
