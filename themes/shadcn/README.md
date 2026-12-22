# Overprint for shadcn/ui

Use Pop for the light appearance and Night for the dark appearance. Both share a small corner radius and five chart colors. The theme sets CSS variables for surfaces, text, buttons, form controls, charts and the sidebar. It leaves your components and fonts in place.

![The same table in Pop and Night](../previews/shadcn.png)

## Install

In a Tailwind CSS 4 project with shadcn/ui and CSS variables enabled, save [overprint.json](overprint.json) alongside `components.json`. Use the **Raw** download to get the JSON file. Review your current styles first. The CLI updates the variables in your global stylesheet.

```sh
npx shadcn@4.24.1 add ./overprint.json
```

Check the stylesheet diff. Switch the `dark` class on the document root to see Night. To undo the change, revert the theme variables in that diff. For a CSS-only copy, use the [exporter](../README.md) and load `shadcn/overprint.css` after the default variables.

## Keep the colors in sync

The [registry item](https://ui.shadcn.com/docs/registry/registry-item-json) and plain CSS come from the same role mapping in [web.js](../web.js). After changing the palette, export to a new directory, replace the JSON here with the generated copy and run `node --test tests/themes.test.js` from the repository root.
