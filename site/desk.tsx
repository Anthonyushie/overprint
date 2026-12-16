import { dialogTrigger } from "./dialog-trigger";
import { version } from "../package.json";
import { createEffect, createSignal, For, Show, type JSX } from "solid-js";
import { Button, Drawer, Icon } from "../src/solid";
import { Stamp } from "./art";
import type { Studio } from "./studio";
import catalog from "../src/catalog.json";

export const pages = [
  { slug: "admin", name: "Overview", icon: "grid" },
  { slug: "jobs", name: "Print jobs", icon: "printer" },
  { slug: "stock", name: "Paper stock", icon: "layers" },
  { slug: "activity", name: "Activity", icon: "pulse" },
  { slug: "lab", name: "Run explorer", icon: "layers" },
  { slug: "proof", name: "Proof room", icon: "pulse" },
  { slug: "components", name: "Components", icon: "blocks" },
  { slug: "tokens", name: "Tokens", icon: "swatches" },
  { slug: "guide", name: "Guide", icon: "book" },
  { slug: "showcase", name: "Showcase", icon: "up" },
] as const;

export function Desk(p: {
  studio: Studio;
  page: string;
  launch: () => void;
  onReselect: () => void;
  themes: JSX.Element;
  comparison: JSX.Element;
  preferences: JSX.Element;
  notifications: JSX.Element;
  children: JSX.Element;
}) {
  const [menu, setMenu] = createSignal(false);
  const [collapsed, setCollapsed] = createSignal(false);
  const current = () => pages.find((item) => item.slug === p.page)?.name;
  createEffect(() => {
    if (p.page) setMenu(false);
  });
  const links = () => (
    <nav aria-label="Workspace">
      <For each={pages}>
        {(item, i) => (
          <>
            <Show when={i() === 0 || item.slug === "components"}>
              <span class="op-meta">
                {i() === 0 ? "Workspace" : "Design system"}
              </span>
            </Show>
            <a
              href={"#" + item.slug}
              aria-current={item.slug === p.page ? "page" : undefined}
              title={item.name}
              aria-label={collapsed() && !menu() ? item.name : undefined}
              onClick={(event) => {
                setMenu(false);
                // A link to the current hash won't dispatch hashchange.
                if (
                  item.slug === p.page &&
                  !event.metaKey &&
                  !event.ctrlKey &&
                  !event.shiftKey &&
                  !event.altKey
                ) {
                  event.preventDefault();
                  p.onReselect();
                }
              }}
            >
              <Icon name={item.icon} />
              <span>{item.name}</span>
              <Show when={item.slug === "jobs" || item.slug === "components"}>
                <small>
                  {item.slug === "jobs" ? p.studio.openJobs() : catalog.length}
                </small>
              </Show>
            </a>
          </>
        )}
      </For>
    </nav>
  );
  return (
    <div class="desk" data-fold={collapsed()}>
      <aside class="rail">
        <a class="logo" href="#admin" aria-label="Overprint overview">
          <Stamp />
          <span>Overprint</span>
        </a>
        {links()}
        <div class="registration">
          <div aria-hidden="true">
            <For each={["blue", "lilac", "orange", "yellow", "green", "ink"]}>
              {(color) => (
                <i style={{ background: "var(--op-" + color + ")" }} />
              )}
            </For>
          </div>
          <span class="op-meta">
            Overprint / {version.slice(0, version.lastIndexOf("."))}
          </span>
        </div>
      </aside>
      <Drawer open={menu()} onClose={() => setMenu(false)} title="Overprint">
        <Show when={menu()}>{links()}</Show>
      </Drawer>
      <div class="workspace">
        <header class="tools">
          <div class="crumb">
            <Button
              tone="quiet"
              class="fold"
              aria-expanded={!collapsed()}
              aria-label={collapsed() ? "Expand sidebar" : "Collapse sidebar"}
              onClick={() => setCollapsed(!collapsed())}
            >
              <Icon name="sidebar" />
            </Button>
            <Button
              tone="quiet"
              class="menu"
              aria-expanded={menu()}
              aria-label="Open navigation"
              {...dialogTrigger(() => setMenu(true))}
            >
              <Icon name="menu" />
            </Button>
            {p.notifications}
            <span>Overprint</span>
            <span>/</span>
            <strong>{current()}</strong>
          </div>
          <button
            class="launch"
            aria-label="Search… ⌘ K · Open command palette"
            aria-keyshortcuts="Meta+k Control+k"
            {...dialogTrigger(p.launch)}
          >
            <Icon name="search" size={16} />
            <span>Search…</span> <kbd>⌘ K</kbd>
          </button>
          {p.comparison}
          {p.themes}
          <div class="view-options">{p.preferences}</div>
        </header>
        <main aria-label={current()} id="main" tabIndex={-1}>
          {p.children}
        </main>
      </div>
    </div>
  );
}
