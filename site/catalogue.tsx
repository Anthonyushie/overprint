import { createMemo, For, Show } from "solid-js";
import { examples, usage } from "virtual:examples";
import { Button, Icon, Input, Notice, Panel, Row } from "../src/solid";
import {
  entries,
  group,
  groups,
  query,
  setGroup,
  setQuery,
} from "./catalogue-state";
import { Source } from "./source";
import { RecordClub } from "./record-club";
export default function Catalogue() {
  const visible = createMemo(() => {
    const term = query().trim().toLowerCase();
    const selected = group();
    return entries.filter(
      (c) =>
        (selected === "All" || c.group === selected) && c.search.includes(term),
    );
  });
  function showGroup(name: string) {
    setQuery("");
    setGroup(name);
  }
  return (
    <section class="manual kitchen">
      <div class="bar page-title">
        <div>
          <div class="op-meta">
            Design system / {entries.length} live examples
          </div>
          <h1>
            Components<span class="period">.</span>
          </h1>
        </div>
        <Row>
          <a class="op-button" href="#admin">
            Studio overview <Icon name="arrow" />
          </a>
          <a class="op-button" data-tone="primary" href="#lab">
            Run explorer <Icon name="arrow" />
          </a>
        </Row>
      </div>
      <div class="kit-filter">
        <Input
          label="Find a component"
          value={query()}
          type="search"
          placeholder="Search by component or group"
          onInput={(e) => setQuery(e.currentTarget.value)}
        />
        <div class="op-row">
          <span role="status">
            {visible().length} of {entries.length}
          </span>
          <Button
            tone="quiet"
            disabled={!query() && group() === "All"}
            onClick={() => showGroup("All")}
          >
            Clear filters
          </Button>
        </div>
      </div>
      <div class="kit-groups" role="group" aria-label="Component groups">
        <For each={groups}>
          {(name) => (
            <button
              aria-pressed={name === group()}
              onClick={() => showGroup(name)}
            >
              {name}
            </button>
          )}
        </For>
      </div>
      <Show when={group() === "Workspace" && !query()}>
        <RecordClub />
      </Show>
      <For
        each={visible()}
        fallback={
          <Notice>
            No matching component. Clear the filters to see all examples.
          </Notice>
        }
      >
        {(c) => {
          const Demo = examples[c.i];
          return (
            <article class="example" data-name={c.name}>
              <div>
                <span class="op-meta">
                  {c.group} / {String(c.i + 1).padStart(2, "0")}
                </span>
                <h2>{c.name}</h2>
                <p>{usage[c.i]}</p>
              </div>
              <Source name={c.name} hosts={c.group === "AI tools"} />
              <Panel>
                <Demo />
              </Panel>
            </article>
          );
        }}
      </For>
    </section>
  );
}
