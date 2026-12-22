import { night as n, pop } from "./palette.js";

function variables(colors) {
  return Object.entries(colors)
    .map(([name, value]) => `  --${name}: ${value};`)
    .join("\n");
}

function shadcn(c) {
  return {
    background: c.paper,
    foreground: c.ink,
    card: c.panel,
    "card-foreground": c.ink,
    popover: c.panel,
    "popover-foreground": c.ink,
    primary: c.primary,
    "primary-foreground": c["on-primary"],
    secondary: c.well,
    "secondary-foreground": c.ink,
    muted: c.well,
    "muted-foreground": c.muted,
    accent: c.highlight,
    "accent-foreground": c.ink,
    destructive: c.danger,
    "destructive-foreground": c.paper,
    border: c.rule,
    input: c.edge,
    ring: c.action,
    "chart-1": c.blue,
    "chart-2": c.green,
    "chart-3": c.orange,
    "chart-4": c.lilac,
    "chart-5": c.yellow,
    sidebar: c.rail,
    "sidebar-foreground": c.ink,
    "sidebar-primary": c.primary,
    "sidebar-primary-foreground": c["on-primary"],
    "sidebar-accent": c.highlight,
    "sidebar-accent-foreground": c.ink,
    "sidebar-border": c.rule,
    "sidebar-ring": c.action,
    radius: "0.25rem",
  };
}

const cssVars = { light: shadcn(pop), dark: shadcn(n) };

const highlight = `.hljs {
  color: ${n.ink};
  background: ${n.paper};
}
.hljs-comment, .hljs-quote { color: ${n.muted}; font-style: italic; }
.hljs-doctag, .hljs-keyword, .hljs-formula, .hljs-selector-tag,
.hljs-meta .hljs-keyword { color: ${n.lilac}; }
.hljs-title, .hljs-section, .hljs-selector-id,
.hljs-title.function_ { color: ${n.blue}; }
.hljs-type, .hljs-title.class_, .hljs-built_in,
.hljs-attr, .hljs-attribute, .hljs-selector-class { color: ${n.yellow}; }
.hljs-number, .hljs-literal, .hljs-regexp, .hljs-symbol,
.hljs-variable.language_ { color: ${n.orange}; }
.hljs-tag, .hljs-meta, .hljs-name, .hljs-bullet,
.hljs-template-variable, .hljs-link { color: ${n.cyan}; }
.hljs-string, .hljs-meta .hljs-string, .hljs-addition { color: ${n.good}; }
.hljs-subst, .hljs-variable, .hljs-params { color: ${n.ink}; }
.hljs-deletion { color: ${n.danger}; text-decoration: line-through; }
.hljs-emphasis { font-style: italic; }
.hljs-strong, .hljs-section { font-weight: bold; }
.hljs-link { text-decoration: underline; }
`;

const prism = `code[class*="language-"], pre[class*="language-"] {
  color: ${n.ink};
  background: ${n.paper};
  font-family: "Geist Mono", ui-monospace, monospace;
  text-align: left;
  white-space: pre;
  line-height: 1.55;
  tab-size: 2;
}
pre[class*="language-"] { overflow: auto; padding: 1em; }
:not(pre) > code[class*="language-"] { padding: .12em .3em; white-space: normal; }
.token.comment, .token.prolog, .token.doctype, .token.cdata { color: ${n.muted}; }
.token.keyword, .token.atrule, .token.operator { color: ${n.lilac}; }
.token.function, .token.selector { color: ${n.blue}; }
.token.property, .token.class-name, .token.attr-name { color: ${n.yellow}; }
.token.number, .token.boolean, .token.constant, .token.regex { color: ${n.orange}; }
.token.builtin, .token.tag, .token.url, .token.symbol, .token.entity { color: ${n.cyan}; }
.token.string, .token.char, .token.attr-value, .token.inserted { color: ${n.good}; }
.token.deleted { color: ${n.danger}; text-decoration: line-through; }
.token.bold, .token.important { font-weight: bold; }
.token.italic { font-style: italic; }
`;

const markdown = `:where(.overprint, .markdown-section, #write) {
  font: 1rem/1.65 Geist, system-ui, sans-serif;
  color: ${pop.ink};
  background: ${pop.paper};
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
:where(.overprint, .markdown-section, #write) :is(h1,h2,h3) {
  letter-spacing: -.035em;
  line-height: 1.12;
  text-wrap: balance;
  break-after: avoid;
}
:where(.overprint, .markdown-section, #write) h1 {
  border-top: .14em solid;
  padding-top: .6em;
  font-size: clamp(2rem, 6vw, 3.25rem);
}
:where(.overprint, .markdown-section, #write) a { color: ${pop.action}; text-underline-offset: .18em; }
:where(.overprint, .markdown-section, #write) :focus-visible { outline: 3px solid ${pop.action}; outline-offset: 2px; }
:where(.overprint, .markdown-section, #write) blockquote { margin-inline: 0; padding: .25em 1em; border-inline-start: .3em solid ${pop.action}; background: ${pop.highlight}; }
:where(.overprint, .markdown-section, #write) img { max-width: 100%; }
:where(.overprint, .markdown-section, #write) pre { padding: 1em; overflow: auto; background: ${pop.well}; }
:where(.overprint, .markdown-section, #write) code { font: .9em/1.6 "Geist Mono", ui-monospace, monospace; }
:where(.overprint, .markdown-section, #write) table { border-collapse: collapse; width: 100%; }
:where(.overprint, .markdown-section, #write) :is(th, td) { padding: .5em .4em; border-bottom: 1px solid ${pop.rule}; }
:where(.overprint, .markdown-section, #write) th { border-bottom: 2px solid; }
:where(.overprint, .markdown-section, #write) tr { break-inside: avoid; }
@media print {
  :where(.overprint, .markdown-section, #write) pre { white-space: pre-wrap; }
}
`;

export const web = {
  "shadcn/overprint.json": {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: "overprint",
    type: "registry:theme",
    title: "Overprint",
    description: "Pop and Night colors for tables, charts and sidebars.",
    cssVars,
  },
  "shadcn/overprint.css": `:root {
${variables(cssVars.light)}
}
.dark {
${variables(cssVars.dark)}
}
`,
  "daisyui/overprint.css": `@plugin "daisyui/theme" {
  name: "overprint";
  default: false;
  prefersdark: false;
  color-scheme: "dark";
${variables({
  "color-base-100": n.paper,
  "color-base-200": n.panel,
  "color-base-300": n.well,
  "color-base-content": n.ink,
  "color-primary": n.primary,
  "color-primary-content": n["on-primary"],
  "color-secondary": n.cyan,
  "color-secondary-content": n.paper,
  "color-accent": n.orange,
  "color-accent-content": n.paper,
  "color-neutral": n.rule,
  "color-neutral-content": n.ink,
  "color-info": n.blue,
  "color-info-content": n.paper,
  "color-success": n.good,
  "color-success-content": n.paper,
  "color-warning": n.yellow,
  "color-warning-content": n.paper,
  "color-error": n.danger,
  "color-error-content": n.paper,
  "radius-selector": ".25rem",
  "radius-field": ".25rem",
  "radius-box": ".5rem",
  "size-selector": ".25rem",
  "size-field": ".25rem",
  border: "1px",
  depth: "0",
  noise: "0",
})}
}
`,
  "highlight/overprint-night.css": highlight,
  "prism/overprint-night.css": prism,
  "markdown/overprint.css": markdown,
  "obsidian/overprint-tables.css": `.markdown-rendered table, .cm-html-embed table {
  font-variant-numeric: tabular-nums;
  --table-header-weight: 650;
  --table-header-background: var(--background-secondary);
  --table-header-border-width: 0 0 2px;
  --table-row-alt-background: var(--background-secondary);
  --table-cell-padding: .4em .7em;
}
.markdown-rendered tr:hover td {
  background-color: var(--background-modifier-hover);
}
.markdown-rendered :is(th, td)[align="right"] {
  font-family: "Geist Mono", var(--font-monospace);
}
`,
};
