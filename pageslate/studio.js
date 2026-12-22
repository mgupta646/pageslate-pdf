import { transfer } from "./store.mjs";
import { paginate } from "./paginate.mjs";
const $ = (id) => document.getElementById(id),
  canvas = $("image"),
  ctx = canvas.getContext("2d"),
  msg = (t) => ($("status").textContent = t);
let base,
  ops = [],
  origin;
function draw() {
  if (!base) return;
  let x = 0,
    y = 0,
    w = base.width,
    h = base.height;
  for (const o of ops)
    if (o.tool === "Crop") {
      x += o.x;
      y += o.y;
      w = o.w;
      h = o.h;
    }
  canvas.width = w;
  canvas.height = h;
  ctx.drawImage(base, -x, -y);
  for (const o of ops) {
    if (o.tool === "Crop") {
      x -= o.x;
      y -= o.y;
      continue;
    }
    ctx.fillStyle = o.tool === "Mask" ? "#000" : "#ffdf0066";
    ctx.strokeStyle = "#f43f5e";
    ctx.lineWidth = 4;
    if (o.tool === "Outline") ctx.strokeRect(o.x - x, o.y - y, o.w, o.h);
    else ctx.fillRect(o.x - x, o.y - y, o.w, o.h);
  }
  $("undo").disabled = !ops.length;
}
async function open(blob) {
  try {
    const img = await createImageBitmap(blob);
    if (
      img.width * img.height > 45000000 ||
      Math.max(img.width, img.height) > 32000
    ) {
      img.close();
      throw Error();
    }
    base?.close();
    base = img;
    ops = [];
    canvas.hidden = false;
    draw();
    msg(
      "Drag to edit. Mask permanently covers pixels in the exported file. Check before sharing.",
    );
  } catch {
    msg("Cannot open image. Try a smaller PNG or JPEG.");
  }
}
$("file").onchange = (e) => open(e.target.files[0]);
$("undo").onclick = () => {
  ops.pop();
  draw();
};
function pos(e) {
  const r = canvas.getBoundingClientRect();
  return [
    Math.round(
      Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * canvas.width,
    ),
    Math.round(
      Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) * canvas.height,
    ),
  ];
}
canvas.onpointerdown = (e) => {
  if (!base) return;
  canvas.setPointerCapture(e.pointerId);
  origin = pos(e);
};
function box(e) {
  const [x, y] = pos(e);
  return {
    x: Math.min(x, origin[0]),
    y: Math.min(y, origin[1]),
    w: Math.abs(x - origin[0]),
    h: Math.abs(y - origin[1]),
    tool: $("tool").value,
  };
}
canvas.onpointermove = (e) => {
  if (!origin) return;
  const b = box(e);
  draw();
  ctx.strokeStyle = "#397cff";
  ctx.lineWidth = 3;
  ctx.strokeRect(b.x, b.y, b.w, b.h);
};
canvas.onpointerup = (e) => {
  if (!origin) return;
  const b = box(e);
  origin = null;
  if (b.w && b.h) ops.push(b);
  draw();
};
canvas.onpointercancel = () => {
  origin = null;
  draw();
};
function save(blob, ext) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "PageSlate." + ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
$("png").onclick = () => {
  if (base) canvas.toBlob((b) => (b ? save(b, "png") : msg("Export failed")));
};
$("pdf").onclick = async () => {
  if (!base) return;
  $("pdf").disabled = true;
  msg("Preparing pages…");
  try {
    const snapshot = await createImageBitmap(canvas);
    try {
      const bytes = await paginate(
        PDFLib.PDFDocument,
        snapshot.width,
        snapshot.height,
        async (top, rows) => {
          const tmp = document.createElement("canvas");
          tmp.width = snapshot.width;
          tmp.height = rows;
          tmp.getContext("2d").drawImage(snapshot, 0, -top);
          return (await new Promise((r) => tmp.toBlob(r))).arrayBuffer();
        },
        $("paper").value,
      );
      save(new Blob([bytes], { type: "application/pdf" }), "pdf");
      msg("PDF ready.");
    } finally {
      snapshot.close();
    }
  } catch (e) {
    msg(e.message);
  } finally {
    $("pdf").disabled = false;
  }
};
if (location.hash.length > 1)
  transfer(location.hash.slice(1))
    .then(open)
    .catch(() => msg("Capture unavailable. Try again."));
