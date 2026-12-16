import { PNG } from "pngjs";
// The same achromatic tile on every build keeps paper grain stable in visual tests.
export function paperTile() {
  const image = new PNG({ width: 128, height: 128 });
  let state = 4173;
  for (let i = 0; i < image.data.length; i += 4) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const shade = state >>> 24;
    image.data.set([shade, shade, shade, 255], i);
  }
  return (
    'url("data:image/png;base64,' +
    PNG.sync.write(image, { colorType: 0 }).toString("base64") +
    '")'
  );
}
