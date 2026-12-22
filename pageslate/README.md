# PageSlate

Capture a website or open a local image. Drag to crop, highlight, outline or cover private pixels, then save a flattened PNG or an A4 or US Letter PDF. A local JavaScript module splits a raster at whole row boundaries before encoding. Masked pixels are replaced in the exported bitmap. The original file is unchanged. Verify each exported page before sharing.

## Reproduce

Use Node 24 in this folder.

```sh
npm ci
node --test test.mjs
node build.mjs
cd dist
zip -r ../PageSlate.zip .
```

Open chrome://extensions, enable developer mode and choose Load unpacked on the dist directory. Pin PageSlate. Try a page taller than two viewports. Keep the popup open and compare the last page with the original. Also test a local image, undo a crop, mask a region and verify the PNG and both paper sizes.

## Integration

The pinned pdf-lib 1.17.1 browser distribution is copied locally during the build. The paginate module accepts a compatible PDFDocument constructor, source dimensions and a callback returning encoded PNG rows. This keeps DOM and capture APIs out of the reusable logic. Each PDF page embeds only its flattened slice. There is no searchable text layer.

## Privacy and limits

The activeTab permission grants temporary access on user action. Scripting reads geometry and scrolls the page. A temporary IndexedDB entry passes the image to the editor and is removed on retrieval or replaced at the next capture. No remote services. Chrome internal pages are restricted. Sticky elements can repeat and virtualized lists, nested scrollers and moving content may produce partial results. The capture covers the viewport width and up to 50 screens, 32,000 pixels in height and 45 million total pixels. Exports are limited to 150 pages.
