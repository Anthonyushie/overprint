# Working with Overprint

## Choose your entry point

- **Native HTML.** Use the styles in `dist/library/overprint.css`. See [the working specimen](../site/native.html). No JavaScript is required for CSS, layout, native input or disclosure behavior.
- **Solid.** Import from `@vincentkoc/overprint/solid` in a browser application. Supply Solid 1.9 or newer in the 1.x line. The library is already compiled for the DOM. Your bundler still compiles your own JSX. Server rendering and hydration are outside this version.
- **React or Vue.** Import `@vincentkoc/overprint/css` once, then import from the `/react` or `/vue` entry. Use React and React DOM 19 or Vue 3.5, plus Solid 1.9 in either case. Each adapter includes native Surface and Button controls, plus NetworkGraph, TraceWaterfall, ContextMeter and EvalMatrix. The data views mount in the browser. Replace props and arrays when data changes. In Vue, use `@change` for selection. In React, pass `onChange`. The preview Guide has complete TypeScript examples.
- **Local compiler.** Use the command below for an individual TSX module. Output is JavaScript with ESM imports. A bundler resolves them. Typecheck separately with TypeScript, JSX preserve and Solid as the JSX import source.

```sh
npx --no-install overprint solid Card.tsx Card.js
npx --no-install overprint tokens studio.json studio.css
```

Choose new output paths. The CLI refuses to replace an existing file. The same operations are available as `compileSolid(source, filename)` and `compileTokens(document)` from the compiler export.

## Theme a section

Copy [the token document](../src/tokens.json). Retain the scales and clone a theme under a fresh key such as `overprint-lake`. Each role takes a six-digit hex value. Keep every scale ascending and preserve its length. Run the token compiler. Load the generated sheet after the core stylesheet and set `data-theme="overprint-lake"` on the section with class `op`. The bundled theme names also work as classes. Choose one theme per element.

Body text and secondary text use ink and muted. Use edge for control boundaries, rule for decorative dividers and action for interactive emphasis. Use the five spot colours for graphics. Never assume a spot is a legible text colour. Mono has zero chroma. Night uses a Tokyo Night palette with indigo panels, a darker rail, periwinkle text, cyan and violet plots. Use primary with on-primary, and selected with on-selected. Existing custom palettes derive these pairs from ink and paper until you set them explicitly.

Set `finish="paper"` on Surface or `data-finish="paper"` on the outer .op element for a fine grain. It uses a local monochrome tile, ignores pointer events and disappears in print and forced colours. Use one paper layer per page. Motion follows the reduced motion preference. The compiler checks text, action pairs and essential boundaries. Check the final composition in the browser as well.

Space, type, radius, layout and depth steps use pixels. Motion uses milliseconds. Reference the scale with `var(--op-space-4)` or `var(--op-motion-0)`. Choose compact density for repeated rows with `data-density="compact"`. Keep the more generous default for touch-heavy views. Use wrapping rows and the responsive grid. An overflowing table should scroll inside its labelled region.

## Compose a workflow

| Need | Start with | Content rule |
| --- | --- | --- |
| Check progress | Metric, Meter, Badge | Include the unit, limit and time window. A missing value gets words. Zero stays zero. |
| Inspect activity | Timeline, Log, Drawer | Give entries a timestamp and outcome. Limit the log to a bounded recent slice. Provide full history separately. |
| Compare quantities | Chart, Sparkline, Heatmap, Table | Plot equally spaced samples. Use a null for missing measurements. Give each point a short label and one shared unit. Set `previous` on each sample to trace a comparison. Use `mode="bar"` for counts. Keep a sparkline beside the number it summarises. Heatmap counts are nonnegative. |
| Browse a collection | Input, Grid, Pagination, Drawer | Label the search field. Preserve filters while inspecting details. Start at page one. |
| Change settings | Field controls, Switch, Notice | State what will change. Use a switch for immediate effects and checkboxes for selections. Describe the recovery action after a failure. |
| Show a command | CommandPalette, Dialog, Button | Offer a visible trigger alongside any shortcut. Restore focus on Escape. Reserve modal dialogs for decisions. |

Write dates with a month name and year. Include a zone for times shared across regions. Keep units beside numbers. Avoid ambiguous abbreviations, clipped identifiers and colour-only warnings. Empty results should explain which filter to change. Pending actions must visibly finish, fail or return to an available state.

Use Button for actions and a link for navigation. Keep stable labels for toggles. Dialog and Drawer are controlled by the caller's open state. Update it in the close handler. Tabs support horizontal arrows, Home and End. Do not hide essential information inside a tooltip. Use the native date input for local dates.

## Inspect a run

Use `NetworkGraph` with a unique ID and a short label for each node. Edges use `from` and `to` IDs. Directed flows stack vertically in narrow views. A loop switches to Orbit. Select a node with the pointer or arrow keys and expand Connections for the names of its neighbours. Pair `value` with `onChange` to synchronise a graph with an inspector. Use small graphs with readable labels and group large datasets before rendering.

Give a `TraceWaterfall` the same IDs as the graph. Supply start offsets and durations in milliseconds from one origin. Parallel calls can overlap. Use `failed` for an unsuccessful call. The optional `elapsed` prop takes a playback position in milliseconds. Leave it out to show the complete trace.

```tsx
import "@vincentkoc/overprint/css"
import { createSignal } from "solid-js"
import { NetworkGraph, Surface, TraceWaterfall } from "@vincentkoc/overprint/solid"

export default function Run() {
  const [step, select] = createSignal("read")
  const spans = [
    { id: "read", label: "Read", start: 0, duration: 12 },
    { id: "write", label: "Write", start: 12, duration: 87 },
  ]
  return (
    <Surface theme="overprint-night">
      <NetworkGraph label="Caption" nodes={spans} edges={[{ from: "read", to: "write" }]}
        value={step()} onChange={select} />
      <TraceWaterfall label="Timing" spans={spans} value={step()} onChange={select} />
    </Surface>
  )
}
```

- Use `ContextMeter` for a positive token limit and whole, nonnegative section counts. Include reserved output as a separate section. The meter reports overages even when the bar is full.
- Give `EvalMatrix` one score per column, from 0 to 1. A zero score appears as 0%. Use `null` for a skipped evaluation. Arrow keys move between cells. Selection returns a row ID and a zero-based column index.
- Use `FrostPanel` where a short readout overlaps artwork. Blur takes a radius from 0 to 24 pixels and defaults to 10. The panel becomes opaque for reduced transparency, forced colours and print.

Open Lab in the local preview to replay two fictional captioning runs. The AI tools group in Components has a live example of each data view. Choose Source, then Copy JSX. Each example exports a default Solid component with its own imports and state.

## Feedback and offline use

Mount `LiveRegion` with an empty message before the action. Update it with a short result and keep the same information visible. Use polite updates for ordinary work. Reserve `priority="assertive"` for urgent errors. Announce the end of an operation instead of every frame of a progress animation. A pending Button retains its name and disables repeat actions.

Supply `NotificationList` with an array of items containing a numeric ID, label, human-readable time and read flag. `onRead` marks the list read and `onClear` clears it in the caller. The preview keeps 20 notifications in memory. The optional desktop alert uses a generic message. The browser can remember permission, but enabling delivery is a per-tab choice that resets on reload.

The bell in the workspace opens **Notifications**. On localhost or HTTPS, choose **Keep available offline** to store the built preview and fonts. Open the same address after **Ready offline** appears. Only static assets are cached. Edits and notifications last until reload. If browser storage is evicted, go online and enable offline use again. Turn it off to remove the preview cache. Installing the component package does not register a service worker.

Use `motion="reduce"` on a Surface to disable transitions and decorative animation in that region. System reduced motion always wins. The preview offers the same choice in Notifications and in command search. Playback in Lab starts only on request. Pause or scrub to inspect a single step.

## Screen reader walkthrough

Use a real screen reader with the browser and input method your team supports. Record the reader, browser and OS versions, spoken feedback and any focus problems. These are manual checks.

1. From the top of Admin, activate **Skip to content**. Confirm the overview landmark is announced. Collapse the sidebar and check that the icon links retain names.
2. Press ⌘K or Ctrl+K and type NetworkGraph. Listen for the instructions, result count and selected command. Press Escape and verify focus returns to the opener.
3. Create a print job. Enter spaces in the title and leave the field. Confirm the error is associated with it. Save a valid title, then inspect the bell count and notification history.
4. In Lab, select graph nodes and timeline rows with the keyboard. Check the selected step, the expanded connections list, timings and missing scores. Verify that replay does not announce each animation frame.
5. In Components, find LiveRegion and save two revisions. Confirm each result is announced once without stealing focus. Repeat with reduced motion and enlarged text.

Chromium accessibility tree assertions, contrast rules and keyboard tests complement this walkthrough. They cannot establish what a reader actually speaks or certify conformance.

## Design tools

Build first. The local plugin in `dist/design/` has no network permission. Use Figma Desktop to create an empty local development plugin. Keep its assigned ID and point its manifest at the built `plugin.js` using the settings in `design/manifest.json`. Install Geist Regular and Geist Mono Regular for the design host. Run in a blank local file. Do not publish the library.

The plugin creates separate collections per palette, numeric scales, type styles and nine variable-bound samples. A second run refuses to duplicate collections. The offline harness covers the plugin contract. Confirm font loading, variable binding and layout in the design host before design handoff.

## Agent tools

The [skill](../skills/overprint/SKILL.md) is opt-in. Use the installed `overprint-mcp` executable as a stdio server, or run `node dist/library/mcp.js`. Call `overprint_lookup` with an empty object for the index and a name such as `{"name":"Drawer"}` for the JSX fragment and usage. The interactive catalogue adds signal declarations and imports. The server reads only its bundled catalogue.

## Migration

From 0.1, remove overrides that depended on rounded controls. The radius scale is still available as a token. Busy buttons keep their visible label, so select them by name and check `aria-busy` for progress. Checkbox and Switch reflect the controlled value when changes are deferred or rejected. Update that value when accepting a change. Use the new adapters only for the six listed components.

Existing Chart calls still accept `label`, `unit` and `points`. Values now appear in an expandable table. Replace selectors that depend on the old ordered list. The chart adds a keyboard stop for inspecting a sample with the arrow keys. If your app already binds ⌘K or Ctrl+K, connect that handler to one controlled CommandPalette. The component registers no global shortcut.

For a new consumer, start with one representative page. Load the native stylesheet and scope it under one root. Map local text, surfaces and interactive states to roles. Replace controls one at a time, keeping their event handlers, labels and focus behavior. Compare each theme, keyboard flow and narrow view before removing obsolete CSS. Keep application data, names and integrations inside the consumer.
