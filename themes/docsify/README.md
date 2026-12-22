# Overprint for docsify

Add a heavy title rule, tabular figures and blue callouts to a docsify 4 site. Copy [overprint.css](overprint.css) next to your `index.html`. Load it after docsify’s Vue stylesheet. Keep the existing docsify script and navigation settings.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/docsify@4.13.1/lib/themes/vue.css">
<link rel="stylesheet" href="./overprint.css">
```

The theme uses Geist when available and falls back to your system font. It needs no plugin. Remove the second link to restore the default appearance.

## Example

Try the [sample benchmark](example.md) as the homepage of a test site. All measurements are fictional. Use the menu on a small screen to open the sidebar.

![A benchmark table and callout in docsify](../previews/docsify.png)

[See the narrow layout](../previews/docsify-mobile.png)
