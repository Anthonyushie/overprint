import { lazy, type Component } from "solid-js";

const styles = new Map<string, Promise<void>>();

function loadStyle(name: string) {
  const cached = styles.get(name);
  if (cached) return cached;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = new URL(name, document.baseURI).href;
  const ready = new Promise<void>((resolve, reject) => {
    link.onload = () => resolve();
    link.onerror = () => {
      styles.delete(name);
      link.remove();
      reject(new Error("Could not load the demo stylesheet."));
    };
  });
  styles.set(name, ready);
  document.head.append(link);
  return ready;
}

export function loadDemo<Props extends Record<string, unknown>>(
  load: () => Promise<{ default: Component<Props> }>,
  stylesheet: string,
) {
  return lazy(async () => {
    const [module] = await Promise.all([load(), loadStyle(stylesheet)]);
    return module;
  });
}
