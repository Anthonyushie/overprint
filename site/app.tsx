import {
  createSignal,
  createEffect,
  For,
  Show,
  Match,
  Switch as Cases,
  onCleanup,
} from "solid-js";
import { render } from "solid-js/web";
import { examples, exampleSources } from "virtual:examples";
import catalog from "../src/catalog.json";
import tokens from "../src/tokens.json";
import {
  Button,
  Icon,
  Row,
  Input,
  Stack,
  Panel,
  Grid,
  Table,
  Notice,
  Switch,
  CommandPalette,
  type Command,
  type Theme,
} from "../src/solid";
import { Stamp } from "./art";
import { Editions } from "./editions";
import { Listening } from "./listening";
import { Workshop } from "./workshop";
const names = ["Showcase", "Components", "Tokens", "Guide"];
const demos = ["Paper Studies", "Side B", "Open Studio"];
const themes = Object.keys(tokens.themes) as Theme[];
function storedTheme() {
  try {
    const t = localStorage.getItem("overprint") as Theme;
    if (themes.includes(t)) return t;
  } catch {}
  return themes[0];
}
const [theme, setTheme] = createSignal<Theme>(storedTheme());
function preference(key: string, fallback: boolean) {
  let value = fallback;
  try {
    const raw = localStorage.getItem("overprint-" + key);
    if (raw !== null) value = raw === "true";
  } catch {}
  const [get, set] = createSignal(value);
  return [
    get,
    (next: boolean) => {
      set(next);
      try {
        localStorage.setItem("overprint-" + key, String(next));
      } catch {}
    },
  ] as const;
}
const [compact, setCompact] = preference("compact", false);
const [paper, setPaper] = preference("paper", true);
const [query, setQuery] = createSignal("");
function App() {
  const [page, setPage] = createSignal(location.hash.slice(1) || "showcase");
  const [commands, setCommands] = createSignal(false);
  const index = () =>
    Math.max(0, ["showcase", "records", "workshops"].indexOf(page()));
  const showcase = () =>
    !names.slice(1).some((n) => n.toLowerCase() === page());
  const go = (slug: string) => {
    setCommands(false);
    location.hash = slug;
  };
  function navigate() {
    setCommands(false);
    if (location.hash !== "#components") setQuery("");
    setPage(location.hash.slice(1));
    document.querySelector("main")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  const actions = (): Command[] => [
    ...[...demos, ...names.slice(1)].map((label, i) => ({
      label,
      group: i < 3 ? "Examples" : "Library",
      run: () =>
        go(
          ["showcase", "records", "workshops", "components", "tokens", "guide"][
            i
          ],
        ),
    })),
    {
      label: "Toggle compact spacing",
      group: "View",
      keywords: "density",
      run: () => setCompact(!compact()),
    },
    {
      label: "Toggle paper finish",
      group: "View",
      keywords: "grain texture",
      run: () => setPaper(!paper()),
    },
    ...themes.map((t) => ({
      label: "Use " + t.slice(10).replace(/^./, (c) => c.toUpperCase()),
      group: "Theme",
      keywords: t === "overprint-night" ? "Tokyo dark" : "",
      run: () => setTheme(t),
    })),
    ...catalog.map((c) => ({
      label: c.name,
      group: "Component",
      keywords: c.group,
      run: () => {
        setQuery(c.name);
        if (page() === "components") document.querySelector("main")?.focus();
        else go("components");
        window.scrollTo(0, 0);
      },
    })),
  ];
  function shortcuts(e: KeyboardEvent) {
    if (
      !e.isComposing &&
      !e.altKey &&
      !e.repeat &&
      (e.ctrlKey || e.metaKey) &&
      e.key.toLowerCase() === "k" &&
      !document.querySelector("dialog[open]")
    ) {
      e.preventDefault();
      setCommands(true);
    }
  }
  window.addEventListener("hashchange", navigate);
  window.addEventListener("keydown", shortcuts);
  onCleanup(() => {
    window.removeEventListener("hashchange", navigate);
    window.removeEventListener("keydown", shortcuts);
  });
  createEffect(() => {
    document.documentElement.dataset.theme = theme();
    try {
      localStorage.setItem("overprint", theme());
    } catch {}
  });
  createEffect(() => {
    document.body.dataset.finish = paper() ? "paper" : "flat";
    document.body.dataset.density = compact() ? "compact" : "comfortable";
  });
  return (
    <>
      <a
        href="#main"
        class="skip"
        onClick={(e) => {
          e.preventDefault();
          document.querySelector("main")?.focus();
        }}
      >
        Skip to content
      </a>
      <header class="mast">
        <div class="bound head">
          <a href="#showcase" class="logo">
            <Stamp />
            Overprint
          </a>
          <nav aria-label="Docs">
            <For each={names}>
              {(n) => (
                <a
                  aria-current={
                    (n === "Showcase" ? showcase() : page() === n.toLowerCase())
                      ? "page"
                      : undefined
                  }
                  href={"#" + n.toLowerCase()}
                >
                  {n}
                </a>
              )}
            </For>
          </nav>
          <div class="themes" role="group" aria-label="Theme">
            <For each={themes}>
              {(t) => (
                <button
                  data-id={t}
                  aria-pressed={theme() === t}
                  onClick={() => setTheme(t)}
                >
                  <i />
                  {t.slice(10).replace(/^./, (x) => x.toUpperCase())}
                </button>
              )}
            </For>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} class="bound">
        <Show when={showcase()}>
          <div class="example-bar">
            <button class="jump" onClick={() => setCommands(true)}>
              <Icon name="menu" size={16} />{" "}
              <span class="op-meta">Examples</span>
            </button>
            <nav aria-label="Examples">
              <For each={demos}>
                {(d, i) => (
                  <a
                    href={"#" + ["showcase", "records", "workshops"][i()]}
                    aria-current={index() === i() ? "page" : undefined}
                  >
                    <small>0{i() + 1}</small> {d}
                  </a>
                )}
              </For>
            </nav>
          </div>
        </Show>
        <Cases fallback={<Editions />}>
          <Match when={page() === "components"}>
            <Catalogue launch={() => setCommands(true)} />
          </Match>
          <Match when={page() === "tokens"}>
            <Tokens />
          </Match>
          <Match when={page() === "guide"}>
            <Guide />
          </Match>
          <Match when={page() === "records"}>
            <Listening />
          </Match>
          <Match when={page() === "workshops"}>
            <Workshop />
          </Match>
        </Cases>
      </main>
      <footer class="bound bar">
        <span class="op-meta">Overprint / 0.1</span>
        <Button tone="quiet" onClick={() => setCommands(true)}>
          Jump to…　⌘ / Ctrl K
        </Button>
      </footer>
      <CommandPalette
        open={commands()}
        commands={actions()}
        onClose={() => setCommands(false)}
      />
    </>
  );
}
function Catalogue(p: { launch: () => void }) {
  const visible = () =>
    catalog
      .map((c, i) => ({ ...c, i }))
      .filter((c) =>
        (c.group + " " + c.name).toLowerCase().includes(query().toLowerCase()),
      );
  return (
    <section class="manual">
      <div class="bar">
        <h1>
          Components<span class="period">.</span>
        </h1>
        <button
          class="launch"
          aria-label="Open command palette"
          aria-keyshortcuts="Meta+k Control+k"
          onClick={p.launch}
        >
          <Icon name="search" /> <kbd>⌘ K</kbd>
        </button>
      </div>
      <div class="bar">
        <Input
          label="Find a component"
          value={query()}
          type="search"
          onInput={(e) => setQuery(e.currentTarget.value)}
        />
        <div class="op-row">
          <Switch label="Paper" checked={paper()} onChange={setPaper} />
          <Switch label="Compact" checked={compact()} onChange={setCompact} />
        </div>
      </div>
      <p class="op-help">
        Live Solid examples. Open Source to see the JSX and its local state.
      </p>
      <For
        each={visible()}
        fallback={
          <Notice>
            No matching component. Clear the search to see them all.
          </Notice>
        }
      >
        {(c) => {
          const Demo = examples[c.i];
          return (
            <article class="example">
              <div>
                <span class="op-meta">{c.group}</span>
                <h2>{c.name}</h2>
                <p>{c.usage}</p>
              </div>
              <Stack>
                <Panel>
                  <Demo />
                </Panel>
                <details>
                  <summary>Source</summary>
                  <pre tabIndex={0}>
                    <code>{exampleSources[c.i]}</code>
                  </pre>
                </details>
              </Stack>
            </article>
          );
        }}
      </For>
    </section>
  );
}
function Tokens() {
  return (
    <section class="manual">
      <h1>
        Foundations<span class="period">.</span>
      </h1>
      <h2>{theme()}</h2>
      <div class="swatches">
        <For each={Object.entries(tokens.themes[theme()].colors)}>
          {([key, value]) => (
            <div>
              <div class="swatch" style={{ background: value }} />
              <div class="bar">
                <strong>{key}</strong>
                <code>{value}</code>
              </div>
            </div>
          )}
        </For>
      </div>
      <h2>Type specimen</h2>
      <For each={tokens.scale.type}>
        {(v, i) => (
          <div class="specimen">
            <code>
              type-{i()} / {v}px
            </code>
            <span style={{ "font-size": v + "px" }}>Aa {v}</span>
          </div>
        )}
      </For>
      <Table
        caption="Scale steps"
        columns={["Scale", "Values"]}
        rows={Object.entries(tokens.scale).map(([name, values]) => [
          name,
          values.join(" · ") + (name === "motion" ? " ms" : " px"),
        ])}
      />
    </section>
  );
}
function Guide() {
  return (
    <section class="manual">
      <h1>
        Get started<span class="period">.</span>
      </h1>
      <Grid>
        <Panel>
          <h2>Native HTML</h2>
          <pre>
            <code>
              {
                '<link rel="stylesheet" href="overprint.css">\n<main class="op overprint-pop">\n  <button class="op-button">Proof</button>\n</main>'
              }
            </code>
          </pre>
          <a href="./native.html">Open CSS-only specimen ↗</a>
        </Panel>
        <Panel>
          <h2>SolidJS</h2>
          <pre>
            <code>
              {
                'import "@vincentkoc/overprint/css"\nimport { Surface, Button } from "@vincentkoc/overprint/solid"\n\nexport const Proof = () => (\n  <Surface theme="overprint-night">\n    <Button>Proof</Button>\n  </Surface>\n)'
              }
            </code>
          </pre>
          <a href="#components">Try the components →</a>
        </Panel>
      </Grid>
      <h2>House rules</h2>
      <p>
        Let type do the work. Give each view one clear action. Show units beside
        the numbers, use verbs on buttons and keep labels visible. Pair colour
        with a word or shape.
      </p>
      <h2>Compose a view</h2>
      <p>
        Use the print drawer to inspect a record without losing the collection.
        Use the programme for selection, the player for a time-bound action and
        the catalogue for compact spacing.
      </p>
      <h2>Keyboard</h2>
      <p>
        Use Tab to move, arrows to change tabs, Escape to dismiss a dialog, and
        ⌘K or Ctrl+K to find a component, jump to a page or change the view. Use
        ↑ and ↓ to choose a command and Enter to run it.
      </p>
    </section>
  );
}
render(() => <App />, document.getElementById("root")!);
