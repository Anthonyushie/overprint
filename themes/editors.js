import { mix, night as n, pop } from "./palette.js";

function t3(c) {
  return {
    canvas: c.paper,
    chrome: c.rail,
    sidebar: c.rail,
    sidebarForeground: c.ink,
    sidebarMutedForeground: c.muted,
    sidebarRowSelected: c.highlight,
    sidebarBorder: c.rule,
    surface: c.panel,
    surfaceRaised: c.well,
    text: c.ink,
    textMuted: c.muted,
    border: c.rule,
    focus: c.action,
    accent: c.action,
    accentForeground: c["on-action"],
    accentSurface: c.highlight,
    accentSurfaceForeground: c.ink,
    messageSurface: c.highlight,
    messageForeground: c.ink,
    messageAction: c.action,
    messageActionForeground: c["on-action"],
    // T3 keeps the foreground on hover but defaults the background to T3 Chat.
    messageActionHover: mix(c.action, c.ink, 0.18),
    codeBackground: c.well,
    codeForeground: c.ink,
    terminalBackground: c.paper,
    terminalForeground: c.ink,
    terminalCursor: c.action,
    terminalSelection: c.highlight,
  };
}

const syntax = {
  comment: n.muted,
  keyword: n.lilac,
  string: n.good,
  type: n.yellow,
  function: n.blue,
  number: n.orange,
  variable: n.ink,
  constant: n.cyan,
  operator: n.action,
};

const vimGroups = {
  Normal: [n.ink, n.paper],
  NormalFloat: [n.ink, n.panel],
  Cursor: [n["on-action"], n.action],
  Visual: [n.ink, n.highlight],
  Search: [n.paper, n.yellow],
  LineNr: [n.muted],
  CursorLineNr: [n.action],
  StatusLine: [n.ink, n.well],
  StatusLineNC: [n.muted, n.rail],
  Pmenu: [n.ink, n.panel],
  PmenuSel: [n["on-primary"], n.primary],
  Error: [n.danger],
  ErrorMsg: [n.danger],
  WarningMsg: [n.yellow],
  Identifier: [n.ink],
  Statement: [n.lilac],
  PreProc: [n.cyan],
  Special: [n.orange],
  Todo: [n.paper, n.yellow],
  DiffAdd: [n.good, n.well],
  DiffDelete: [n.danger, n.well],
  DiffChange: [n.cyan, n.well],
  DiffText: [n.paper, n.cyan],
  ...Object.fromEntries(
    Object.entries(syntax).map(([key, color]) => [
      key[0].toUpperCase() + key.slice(1),
      [color],
    ]),
  ),
};

export const editors = {
  "t3/overprint.json": {
    version: 1,
    id: "overprint",
    name: "Overprint",
    author: "vincentkoc",
    description:
      "A dark plum workspace with lilac controls. Switch to light mode for blue accents on white paper.",
    appearance: "dark",
    colors: t3(n),
    variants: { light: t3(pop) },
  },
  "zed/overprint.json": {
    $schema: "https://zed.dev/schema/themes/v0.2.0.json",
    name: "Overprint",
    author: "Vincent Koc",
    themes: [
      {
        name: "Overprint Night",
        appearance: "dark",
        style: {
          background: n.paper,
          text: n.ink,
          border: n.rule,
          "border.focused": n.action,
          "text.muted": n.muted,
          "text.accent": n.action,
          "panel.background": n.rail,
          "surface.background": n.panel,
          "elevated_surface.background": n.well,
          "element.selected": n.highlight,
          "tab.active_background": n.panel,
          "tab.inactive_background": n.rail,
          "status_bar.background": n.rail,
          "editor.background": n.paper,
          "editor.foreground": n.ink,
          "editor.gutter.background": n.paper,
          "editor.line_number": n.muted,
          "editor.active_line.background": n.panel,
          "terminal.background": n.paper,
          "terminal.foreground": n.ink,
          error: n.danger,
          success: n.good,
          warning: n.yellow,
          syntax: Object.fromEntries(
            Object.entries(syntax).map(([key, color]) => [key, { color }]),
          ),
        },
      },
    ],
  },
  "helix/overprint-night.toml": `"ui.background" = { bg = "${n.paper}" }
"ui.text" = "${n.ink}"
"ui.selection" = { bg = "${n.highlight}" }
"ui.cursor" = { fg = "${n["on-action"]}", bg = "${n.action}" }
"ui.statusline" = { fg = "${n.ink}", bg = "${n.well}" }
"ui.linenr" = "${n.muted}"
"ui.linenr.selected" = "${n.action}"
"ui.menu" = { fg = "${n.ink}", bg = "${n.panel}" }
"ui.menu.selected" = { fg = "${n.paper}", bg = "${n.primary}" }
"error" = "${n.danger}"
"warning" = "${n.yellow}"
"diff.plus" = "${n.good}"
"diff.minus" = "${n.danger}"
${Object.entries(syntax)
  .map(
    ([key, color]) =>
      `"${key === "number" ? "constant.numeric" : key}" = "${color}"`,
  )
  .join("\n")}
`,
  "vim/colors/overprint.vim": `" Overprint Night for true-color Vim and Neovim
set background=dark
highlight clear
if exists("syntax_on")
  syntax reset
endif
let g:colors_name = "overprint"
${Object.entries(vimGroups)
  .map(
    ([key, [fg, bg]]) =>
      `highlight ${key} guifg=${fg} guibg=${bg ?? "NONE"} gui=NONE`,
  )
  .join("\n")}
`,
  "firefox/manifest.json": {
    manifest_version: 3,
    version: "1.0",
    name: "Overprint Night",
    theme: {
      colors: {
        frame: n.rail,
        tab_background_text: n.muted,
        tab_selected: n.panel,
        tab_text: n.ink,
        tab_line: n.action,
        toolbar: n.panel,
        toolbar_text: n.ink,
        toolbar_field: n.well,
        toolbar_field_text: n.ink,
        toolbar_field_highlight: n.primary,
        toolbar_field_highlight_text: n["on-primary"],
        popup: n.panel,
        popup_text: n.ink,
        popup_border: n.edge,
        sidebar: n.rail,
        sidebar_text: n.ink,
        sidebar_border: n.rule,
      },
    },
  },
};
