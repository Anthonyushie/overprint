import { ansi, bright, mix, night as n, normal } from "./palette.js";

const name = "Overprint Night";
const author = "Vincent Koc";
const source = "https://github.com/vincentkoc/overprint";
const two = (i) => String(i).padStart(2, "0");
const entries = (colors) =>
  Object.entries(colors)
    .map(([key, color]) => `    ${key}: "${color}"`)
    .join("\n");

const base16 = [
  n.paper,
  n.panel,
  n.highlight,
  n.edge,
  n.muted,
  n.ink,
  mix(n.ink, "#ffffff", 0.5),
  "#ffffff",
  n.danger,
  n.orange,
  n.yellow,
  n.good,
  n.cyan,
  n.blue,
  n.lilac,
  n.primary,
];

function scheme(metadata = "") {
  return `---
name: '${name}'
author: '${author} (${source})'
${metadata}variant: 'dark'

${ansi.map((v, i) => `color_${two(i + 1)}: '${v.toUpperCase()}'`).join("\n")}

background: '${n.paper.toUpperCase()}'
foreground: '${n.ink.toUpperCase()}'
cursor: '${n.action.toUpperCase()}'
`;
}

export const terminal = {
  "gogh/Overprint Night.yml": scheme(
    `author_name: '${author}'\nauthor_url: '${source}'\n`,
  ),
  "iterm/Overprint Night.yml":
    scheme() +
    `cursor_text: '${n["on-action"]}'
selection: '${n.highlight}'
selection_text: '${n.ink}'
link: '${n.cyan}'
`,
  "base16/overprint-night.yaml": `system: "base16"
name: "${name}"
author: "${author}"
slug: "overprint-night"
variant: "dark"
palette:
${base16.map((color, i) => `  base0${i.toString(16).toUpperCase()}: "${color}"`).join("\n")}
`,
  "warp/overprint_night.yaml": `accent: "${n.action}"
background: "${n.paper}"
details: darker
foreground: "${n.ink}"
terminal_colors:
  bright:
${entries(bright)}
  normal:
${entries(normal)}
`,
  "kitty/Overprint Night.conf": `## name: ${name}
## author: ${author}
## license: MIT
## blurb: Pale type, lilac accents and cool shadows on a dark plum background.

background ${n.paper}
foreground ${n.ink}
selection_background ${n.highlight}
selection_foreground ${n.ink}
cursor ${n.action}
cursor_text_color ${n["on-action"]}
url_color ${n.cyan}
active_tab_background ${n.primary}
active_tab_foreground ${n["on-primary"]}
inactive_tab_background ${n.rail}
inactive_tab_foreground ${n.muted}
${ansi.map((v, i) => `color${i} ${v}`).join("\n")}
`,
  "ghostty/Overprint Night": `background = ${n.paper}
foreground = ${n.ink}
cursor-color = ${n.action}
cursor-text = ${n["on-action"]}
selection-background = ${n.highlight}
selection-foreground = ${n.ink}
${ansi.map((v, i) => `palette = ${i}=${v}`).join("\n")}
`,
  "eza/theme.yml": `colourful: true

filekinds:
  normal: {foreground: "${n.ink}"}
  directory: {foreground: "${n.lilac}", is_bold: true}
  symlink: {foreground: "${n.cyan}"}
  executable: {foreground: "${n.good}", is_bold: true}

file_type:
  image: {foreground: "${n.primary}"}
  video: {foreground: "${n.violet}"}
  music: {foreground: "${n.orange}"}
  lossless: {foreground: "${n.orange}"}
  document: {foreground: "${n.blue}"}
  compressed: {foreground: "${n.yellow}"}
  source: {foreground: "${n.cyan}"}
  build: {foreground: "${n.good}"}
  temp: {foreground: "${n.muted}"}

git:
  new: {foreground: "${n.good}"}
  modified: {foreground: "${n.yellow}"}
  deleted: {foreground: "${n.danger}"}
  renamed: {foreground: "${n.cyan}"}
  conflicted: {foreground: "${n.danger}", is_bold: true}

date: {foreground: "${n.muted}"}
header: {foreground: "${n.primary}", is_bold: true}
punctuation: {foreground: "${n.muted}"}
broken_symlink: {foreground: "${n.danger}"}
`,
};
