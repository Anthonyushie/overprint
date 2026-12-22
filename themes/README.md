# Use Overprint outside the gallery

Use [Night](previews/terminal.png) in a terminal, try Pop and Night in T3 Code, or present benchmark results with [Marp](marp/). All examples use fictional data.

From a source checkout with Node.js 22.15 or newer, choose a directory that does not exist yet.

```sh
node themes/export.js overprint-themes
```

The exporter needs no installed packages. It writes plain files to the new directory and refuses to overwrite an existing directory. Inspect the file for your app and import just that file. Keep your original configuration so you can switch back. These are source examples, separate from the npm library.

## Terminals

![Night terminal color sample](previews/terminal.png)

The regular and bright banks share [Night’s colors](../src/tokens.json). The darkest ANSI ink is for backgrounds. Use the foreground color for text on the paper background.

| Output in the new directory | How to use it |
| --- | --- |
| `ghostty/Overprint Night` | Copy into your Ghostty themes directory and set `theme = Overprint Night`. |
| `kitty/Overprint Night.conf` | Save alongside kitty.conf and add `include Overprint Night.conf`. |
| `warp/overprint_night.yaml` | Add to Warp’s themes directory and choose the [new theme](previews/warp.png) in Appearance. |
| `gogh/Overprint Night.yml` | Use as a Gogh theme source. |
| `iterm/Overprint Night.yml` | Put this source in the [iTerm2 Color Schemes](https://github.com/mbadolato/iTerm2-Color-Schemes#how-to-add-new-theme) yaml directory. Run `python3 tools/gen.py -s "Overprint Night"` from that repository. Import the resulting .itermcolors file into iTerm2. |
| `base16/overprint-night.yaml` | Supply this scheme to a Base16 builder for your application. |
| `eza/theme.yml` | Preview with `EZA_CONFIG_DIR="$PWD/overprint-themes/eza" eza --color=always` in a dark terminal. See the [sample listing](previews/eza.png). |

## Editors and browsers

| Output | How to use it |
| --- | --- |
| `t3/overprint.json` | Import in T3 Code’s theme settings or visit the [T3 gallery](https://t3themes.com/themes/overprint/). Switch the app appearance to see the other variant. [Simulated conversation](previews/t3-palette.png) · [Hover colors](previews/t3-hover.png) |
| `vim/colors/overprint.vim` | Place in your Vim or Neovim colors directory. Enable `termguicolors` and run `:colorscheme overprint`. |
| `helix/overprint-night.toml` | Place in your Helix themes directory and run `:theme overprint-night`. |
| `zed/overprint.json` | Copy to your Zed user themes directory and select Overprint Night. |
| `firefox/manifest.json` | Use Firefox’s temporary add-on loader to try the theme locally. |
| `obsidian/overprint-tables.css` | Add to your vault’s snippets directory. Enable it under Appearance for compact tables using your current theme colors. |

## Web pages and slides

- **shadcn/ui**. [Install the registry item](shadcn/) or load `shadcn/overprint.css` after the framework defaults. Toggle the `dark` class to switch [from Pop to Night](previews/shadcn.png). Keep the project’s Tailwind theme mappings.
- **daisyUI 5**. Import `daisyui/overprint.css` in your Tailwind 4 stylesheet with daisyUI enabled. Set `data-theme="overprint"` on a container. [Example controls](previews/daisyui.png)
- **Code**. Load either `highlight/overprint-night.css` or `prism/overprint-night.css` with the matching highlighter. [Compare both](previews/syntax.png)
- **Markdown**. Link `markdown/overprint.css` and put the rendered content inside `<article class="overprint">`. The rules also recognize Typora’s `#write`.
- **docsify 4**. Load [the docsify theme](docsify/) after the Vue stylesheet for a matching sidebar and article. Use `docsify/example.md` to try a sample report.
- **Marp**. From the exported `marp` directory, run `marp --theme ./overprint.css example.md` with Marp CLI installed. Use the `night` slide class for dark slides and `lead` for a larger title.

![A benchmark comparison table in the sample presentation](previews/marp-2.png)

## Verify a change

Run `node --test tests/themes.test.js`. Export into another fresh directory, compare the files and check the affected host before submitting a theme. The tests cover color mapping, contrast pairs and output safety. Desktop app rendering can vary with the host version and fonts.
