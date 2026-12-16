import { For } from "solid-js";
const series = (n: number) => Array.from({ length: n }, (_, i) => i);
const inks = [
  "var(--op-blue)",
  "var(--op-lilac)",
  "var(--op-orange)",
  "var(--op-green)",
  "var(--op-yellow)",
  "var(--op-ink)",
  "var(--op-paper)",
];
export function Stamp() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
      <path
        fill="currentColor"
        fill-rule="evenodd"
        d="M0 9 16 0l16 9-16 9zm0 7 4-2.25 12 6.75 12-6.75L32 16l-16 9zm0 7 4-2.25 12 6.75 12-6.75L32 23l-16 9z"
      />
    </svg>
  );
}
export function Print(p: { index: number }) {
  const ink = (i: number) => inks[(i + p.index) % 5];
  return (
    <svg class="print" viewBox="0 0 400 400" aria-hidden="true">
      <rect width="400" height="400" fill={ink(1)} />
      {p.index % 3 === 0 ? (
        <>
          <circle cx="302" cy="98" r="72" fill={ink(4)} />
          <g transform="rotate(-35 200 200)">
            <For each={series(19)}>
              {(i) => (
                <rect
                  x="42"
                  y={58 + i * 14}
                  width="316"
                  height="132"
                  rx="66"
                  transform={
                    "translate(" + Math.round(46 * Math.sin(i * 0.32)) + " -55)"
                  }
                  fill={i === 18 ? ink(0) : inks[6]}
                  stroke={ink(0)}
                  stroke-width="7"
                />
              )}
            </For>
          </g>
          <circle cx="86" cy="294" r="47" fill={ink(2)} />
          <path
            d="M86 263v62m-31-31h62m-52-21 43 43m-43 0 43-43"
            stroke={inks[5]}
            stroke-width="8"
          />
        </>
      ) : p.index % 3 === 1 ? (
        <>
          <For each={series(16)}>
            {(i) => (
              <g transform={"rotate(" + i * 22.5 + " 200 200)"}>
                <ellipse
                  cx="200"
                  cy="104"
                  rx="35"
                  ry="98"
                  fill={ink(3)}
                  stroke={inks[5]}
                  stroke-width="3"
                />
              </g>
            )}
          </For>
          <circle cx="200" cy="200" r="79" fill={ink(0)} />
          <circle cx="200" cy="200" r="31" fill={inks[5]} />
          <circle cx="200" cy="200" r="12" fill={inks[6]} />
        </>
      ) : (
        <>
          <For each={series(25)}>
            {(i) => (
              <g
                transform={
                  "translate(" +
                  (i % 5) * 80 +
                  " " +
                  Math.floor(i / 5) * 80 +
                  ") rotate(" +
                  90 * ((i * 7 + Math.floor(i / 5)) % 4) +
                  " 40 40)"
                }
              >
                <path
                  d="M0 0H80A80 80 0 0 1 0 80Z"
                  fill={i % 3 === 0 ? inks[5] : ink(3)}
                />
                <path
                  d="M0 0H40A40 40 0 0 1 0 40Z"
                  fill={i % 2 ? ink(0) : inks[6]}
                />
              </g>
            )}
          </For>
        </>
      )}
    </svg>
  );
}
