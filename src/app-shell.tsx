import {
  createSignal,
  createMemo,
  For,
  Show,
  onMount,
  onCleanup,
  type JSX,
} from "solid-js";
import { Drawer, Icon } from "./solid.js";

export type ShellItem = {
  id: string;
  label: string;
  count?: number;
  children?: readonly ShellItem[];
};

export function AppShell(p: {
  title: string;
  items: readonly ShellItem[];
  value: string;
  onChange: (id: string) => void;
  toolbar?: JSX.Element;
  children: JSX.Element;
}) {
  let root!: HTMLDivElement, content!: HTMLDivElement;
  const [narrow, setNarrow] = createSignal(false),
    [fold, setFold] = createSignal(false),
    [open, setOpen] = createSignal(false);
  onMount(() => {
    const breakpoint = 720;
    setNarrow(root.clientWidth < breakpoint);
    let frame = 0;
    const observer = new ResizeObserver(([entry]) => {
      // Swapping the rail for a dock also resizes this container vertically.
      // Do that work outside the observation cycle to avoid a WebKit loop.
      cancelAnimationFrame(frame);
      const small = entry.contentRect.width < breakpoint;
      if (small !== narrow())
        frame = requestAnimationFrame(() => {
          if (!small) setOpen(false);
          setNarrow(small);
        });
    });
    observer.observe(root);
    onCleanup(() => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    });
  });
  function go(id: string) {
    setOpen(false);
    p.onChange(id);
    content.focus({ preventScroll: true });
    content.scrollTop = 0;
  }
  const primary = createMemo(() => p.items.slice(0, 3));
  function link(item: ShellItem) {
    return (
      <button
        type="button"
        aria-current={p.value === item.id ? "page" : undefined}
        onClick={() => go(item.id)}
      >
        <span>{item.label}</span>
        <Show when={item.count != null}>
          <small>{item.count}</small>
        </Show>
      </button>
    );
  }
  function tree(items: readonly ShellItem[]): JSX.Element {
    return (
      <ul>
        <For each={items}>
          {(item) => (
            <li>
              {link(item)}
              <Show when={item.children?.length}>{tree(item.children!)}</Show>
            </li>
          )}
        </For>
      </ul>
    );
  }
  const navigation = () => (
    <nav class="op-tree" aria-label={p.title}>
      {tree(p.items)}
    </nav>
  );
  return (
    <div
      ref={root}
      class="op-shell"
      data-mobile={narrow()}
      data-fold={fold()}
      role="region"
      aria-label={p.title}
    >
      <div class="op-shell-bar">
        <Show when={!narrow()}>
          <button
            class="op-button"
            type="button"
            aria-label={fold() ? "Expand navigation" : "Collapse navigation"}
            aria-expanded={!fold()}
            onClick={() => setFold(!fold())}
          >
            <Icon name="sidebar" />
          </button>
        </Show>
        <strong>{p.title}</strong>
        <div class="op-row">{p.toolbar}</div>
      </div>
      <Show when={!narrow() && !fold()}>{navigation()}</Show>
      <div ref={content} class="op-shell-body" tabIndex={-1}>
        {p.children}
      </div>
      <Show when={narrow()}>
        <nav class="op-dock" aria-label={p.title + " shortcuts"}>
          <For each={primary()}>{link}</For>
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={open()}
            aria-label={"More · All " + p.title + " destinations"}
            onClick={(e) => {
              e.currentTarget.focus({ preventScroll: true });
              setOpen(true);
            }}
          >
            <Icon name="menu" size={16} /> More
          </button>
        </nav>
        <Show when={open()}>
          <Drawer title={p.title} open onClose={() => setOpen(false)}>
            {navigation()}
          </Drawer>
        </Show>
      </Show>
    </div>
  );
}
