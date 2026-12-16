# Overprint

A private design system for people who need to scan a lot of information and still enjoy looking at it. Geist carries the headlines. Geist Mono keeps labels and numbers aligned. One palette can change a whole page or just a single panel.

[![Studio overview in Night](docs/previews/admin.png)](docs/previews/admin.png)

## Try it locally

Use Node 22.15 or newer and npm. The tested Node version is in `.node-version`. These commands build the library, the design plugin and a local gallery.

```sh
npm ci
npm run build
npm run preview
```

Open the URL printed by `npm run preview` while the server is running. Choose **Lab** for the run explorer, or **Admin** to open the sample print studio. Choose **Components** to try the components and inspect their JSX. **Tokens** shows the active colours and scales. **Guide** includes a page that works with JavaScript disabled. Press ⌘K or Ctrl+K to search for a component, switch pages, choose a theme or toggle Paper and Compact. The preview runs only on your machine.

To compare two treatments of the same data, append `?layout=press&theme=pop#admin` to the local preview address. Both layouts use square controls. Choose **Press** for ruled sections and a job grid or **Cards** for separate panels and a ring chart. The switch keeps the selected period, queue and edits. The comparison leaves your saved preferences alone.

| Example | Try this | Phone |
| --- | --- | --- |
| [Proof room](docs/previews/proof.png) | Compare the daily mix, ask about one sample and review a draft. | [Night](docs/previews/mobile-proof.png) |
| [Run explorer](docs/previews/lab.png) | Replay an image-caption trace, inspect a step and compare two evaluations. | [Pop](docs/previews/mobile-lab.png) |
| [Print studio](docs/previews/admin.png) | Select a metric, compare periods, create a job and update the queue. | [Night](docs/previews/mobile-admin.png) |
| [Paper Studies](docs/previews/showcase.png) | Inspect a print, save it and filter the collection. | [Pop](docs/previews/mobile-showcase.png) |
| [Side B](docs/previews/records.png) | Pick a track and play a four-second synthesised preview. | [Mono](docs/previews/mobile-records.png) |
| [Open Studio](docs/previews/workshops.png) | Filter workshops and add a session to your day. | [Night](docs/previews/mobile-workshops.png) |

Open `?theme=night#admin` on the preview to start in Tokyo Night. Click a status under the ring to filter recent jobs. Pick a title to edit it or select rows to change their status together. CSV exports include every matching row. Paper stock tracks sample deliveries independently of the print queue. Jobs, deliveries and activity reset on reload. The browser remembers theme, finish, density and your reduced motion preference.

Choose the bell or search for **Notifications** with ⌘K. Mark updates as read, opt into generic desktop alerts for this tab or choose **Keep available offline**. Wait for **Ready offline** before disconnecting. Reopen the same address in the same browser. Turn the switch off to remove the saved copy. The inbox, job edits and desktop alert switch reset on reload. The browser can remember your permission.

Open `?theme=night#proof` for the **Proof room**. Explore stacked counts and shares, inspect a ranking, then ask the local assistant about the selected day. Try **Save proof** to review a draft or **Check stock** to practise retrying a failed tool. See the [component contracts](docs/guide.md#explore-the-proof-room) and the live examples in `?group=charts#components` and `?group=conversation#components`.

Open `?group=ai#components` for the graph, trace waterfall, context meter and evaluation matrix. Open **Source** to copy Solid, React or Vue code. Select another group to change the examples or use ⌘K to jump straight to a component.

In **Lab**, click any step on the graph or timeline. The inspector shows the input, output, timing and JSON for that step. Replay or scrub through parallel calls, then select an evaluation cell to compare the baseline and revised runs. These examples run locally on synthetic data. No API key or model connection is needed.

[![Side B, the monochrome listening room](docs/previews/records.png)](docs/previews/records.png)
[![Open Studio, a workshop programme at night](docs/previews/workshops.png)](docs/previews/workshops.png)

## Use it in another app

For HTML, copy the CSS and both fonts with their licence files from `dist/library/`. Keep them together. Add `class="op overprint-pop"` to a container. Use `overprint-mono` for pure greys and `overprint-night` for the dark palette.

For Solid, run `npm pack` here. Install that local archive and `solid-js@^1.9` in the consumer. The package includes compiled browser components, declarations, token and TSX compilers, and a local component lookup tool.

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

### React and Vue

Install the same private archive and Solid runtime, then use your host framework. Each adapter exposes `Surface`, `Button`, `NetworkGraph`, `TraceWaterfall`, `ContextMeter` and `EvalMatrix`. The Solid entry includes all 46 catalogue components. Import `@vincentkoc/overprint/css` once.

| Host | Import | Working example |
| --- | --- | --- |
| React 19 and React DOM 19 | `@vincentkoc/overprint/react` | [Linked views in React](site/hosts/react.ts) |
| Vue 3.5 | `@vincentkoc/overprint/vue` | [Linked views in Vue](site/hosts/vue.ts) |

## Verify a change

```sh
npx playwright install chromium
npm run check
```

The browser suite uses bundled Chromium. Its accessibility tree and axe checks are automated. Follow the [screen reader walkthrough](docs/guide.md#screen-reader-walkthrough) for a listening test. The reference captures were made on macOS. Font rasterisation varies by platform. Inspect differences before updating images. The package smoke test installs the private tarball locally. It never publishes it.

All examples are original and fictional. Keep this project private. See [credits](NOTICE.md) for the font licences and palette inspiration.
