# Overprint

A private design system for people who need to scan a lot of information and still enjoy looking at it. Geist carries the headlines. Geist Mono keeps labels and numbers aligned. One palette can change a whole page or just a single panel.

[![Studio overview in Night](docs/previews/admin.png)](docs/previews/admin.png)

## Try it locally

Use Node 22.15 or newer and npm. These commands build the library, the design plugin and a local gallery.

```sh
npm ci
npm run build
npm run preview
```

Open the URL printed by `npm run preview` while the server is running. Choose **Lab** for the run explorer, or **Admin** to open the sample print studio. Choose **Components** to try the components and inspect their JSX. **Tokens** shows the active colours and scales. **Guide** includes a page that works with JavaScript disabled. Press ⌘K or Ctrl+K to search for a component, switch pages, choose a theme or toggle Paper and Compact. The preview runs only on your machine.

To compare two treatments of the same data, append `?layout=press&theme=pop#admin` to the local preview address. Choose **Press** for ruled sections, square controls and a job grid, or **Cards** for the existing dashboard. The switch keeps the selected period, queue and edits. The comparison leaves your saved preferences alone.

| Example | Try this | Phone |
| --- | --- | --- |
| [Run explorer](docs/previews/lab.png) | Replay an image-caption trace, inspect a step and compare two evaluations. | [Pop](docs/previews/mobile-lab.png) |
| [Print studio](docs/previews/admin.png) | Select a metric, compare periods, create a job and update the queue. | [Night](docs/previews/mobile-admin.png) |
| [Paper Studies](docs/previews/showcase.png) | Inspect a print, save it and filter the collection. | [Pop](docs/previews/mobile-showcase.png) |
| [Side B](docs/previews/records.png) | Pick a track and play a four-second synthesised preview. | [Mono](docs/previews/mobile-records.png) |
| [Open Studio](docs/previews/workshops.png) | Filter workshops and add a session to your day. | [Night](docs/previews/mobile-workshops.png) |

Open `?theme=night#admin` on the preview to start in Tokyo Night. Click a status under the ring to filter recent jobs. Pick a title to edit it or select rows to change their status together. CSV exports include every matching row. Paper stock tracks sample deliveries independently of the print queue. Jobs, deliveries and activity reset on reload. The browser remembers theme, finish and density.

Open `?group=ai#components` for the graph, trace waterfall, context meter and evaluation matrix. Select another group to change the examples or use ⌘K to jump straight to a component.

In **Lab**, click any step on the graph or timeline. The inspector shows the input, output, timing and JSON for that step. Replay or scrub through parallel calls, then select an evaluation cell to compare the baseline and revised runs. These examples run locally on synthetic data. No API key or model connection is needed.

[![Side B, the monochrome listening room](docs/previews/records.png)](docs/previews/records.png)
[![Open Studio, a workshop programme at night](docs/previews/workshops.png)](docs/previews/workshops.png)

## Use it in another app

For HTML, copy the CSS and both fonts with their licence files from `dist/library/`. Keep them together. Add `class="op overprint-pop"` to a container. Use `overprint-mono` for pure greys and `overprint-night` for the dark palette.

For Solid, run `npm pack` here. Install that local archive and `solid-js@1` in the consumer. The package includes compiled browser components, declarations, token and TSX compilers, and a local component lookup tool.

```tsx
import "@vincentkoc/overprint/css"
import { Surface, Meter } from "@vincentkoc/overprint/solid"

export function Proofs() {
  return (
    <Surface theme="overprint-night">
      <Meter label="Proofs approved" value={17} max={24} />
    </Surface>
  )
}
```

[Integration guide](docs/guide.md) · [Design brief](docs/spec.md) · [Component catalogue](src/catalog.json) · [Contributing](CONTRIBUTING.md) · [Changes](CHANGELOG.md)

## Verify a change

```sh
npx playwright install chromium
npm run check
```

The browser suite uses bundled Chromium. The reference captures were made on macOS. Font rasterisation varies by platform. Inspect differences before updating images. The package smoke test installs the private tarball locally. It never publishes it.

All examples are original and fictional. Keep this project private. See [credits](NOTICE.md) for the font licences and palette inspiration.
