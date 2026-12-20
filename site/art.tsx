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
// Each tile is a quarter circle. Collect the sectors by ink so a repeated
// print draws four paths instead of mounting 25 groups and 50 paths.
function sectors(radius: number, period: number) {
  const paths = ["", ""];
  const corners = [
    [0, 0, radius, 0],
    [80, 0, 0, radius],
    [80, 80, -radius, 0],
    [0, 80, 0, -radius],
  ];
  for (let i = 0; i < 25; i++) {
    const row = Math.floor(i / 5);
    const [x, y, dx, dy] = corners[(i * 7 + row) % 4];
    const start = `M${(i % 5) * 80 + x} ${row * 80 + y}`;
    paths[i % period ? 1 : 0] +=
      `${start}l${dx} ${dy}a${radius} ${radius} 0 0 1 ${-dy - dx} ${dx - dy}Z`;
  }
  return paths;
}
const outer = sectors(80, 3);
const inner = sectors(40, 2);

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
              <ellipse
                transform={"rotate(" + i * 22.5 + " 200 200)"}
                cx="200"
                cy="104"
                rx="35"
                ry="98"
                fill={ink(3)}
                stroke={inks[5]}
                stroke-width="3"
              />
            )}
          </For>
          <circle cx="200" cy="200" r="79" fill={ink(0)} />
          <circle cx="200" cy="200" r="31" fill={inks[5]} />
          <circle cx="200" cy="200" r="12" fill={inks[6]} />
        </>
      ) : (
        <>
          <path d={outer[0]} fill={inks[5]} />
          <path d={outer[1]} fill={ink(3)} />
          <path d={inner[0]} fill={inks[6]} />
          <path d={inner[1]} fill={ink(0)} />
        </>
      )}
    </svg>
  );
}
