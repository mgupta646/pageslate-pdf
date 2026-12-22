export function layout(width, height, paper = "A4", margin = 24) {
  const [w, h] = paper === "Letter" ? [612, 792] : [595, 842];
  if (
    ![width, height, margin].every(Number.isSafeInteger) ||
    width <= 0 ||
    height <= 0 ||
    height > 32000 ||
    width > 32000 ||
    margin < 0 ||
    margin * 2 >= w
  )
    throw Error("Invalid dimensions");
  const scale = (w - 2 * margin) / width,
    step = Math.max(1, Math.floor((h - 2 * margin) / scale));
  const slices = [];
  for (let top = 0; top < height; top += step) {
    const rows = Math.min(height - top, step);
    slices.push({
      w,
      h,
      top,
      rows,
      x: margin,
      y: h - margin - rows * scale,
      width: w - 2 * margin,
      height: rows * scale,
    });
  }
  return slices;
}
export async function paginate(PDFDocument, width, height, encode, paper) {
  const doc = await PDFDocument.create();
  const slices = layout(width, height, paper);
  if (slices.length > 150) throw Error("Too many pages. Crop the image first.");
  for (const s of slices) {
    const image = await doc.embedPng(await encode(s.top, s.rows));
    doc
      .addPage([s.w, s.h])
      .drawImage(image, { x: s.x, y: s.y, width: s.width, height: s.height });
  }
  return doc.save();
}
