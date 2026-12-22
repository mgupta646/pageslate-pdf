import { transfer } from "./store.mjs";
const $ = (id) => document.getElementById(id),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const edit = (key = "") =>
  chrome.tabs.create({ url: chrome.runtime.getURL("index.html") + "#" + key });
$("open").onclick = () => edit();
async function capture(full) {
  document.querySelectorAll("button").forEach((b) => (b.disabled = true));
  let restore;
  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    const invoke = async (func, ...args) =>
      (
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func,
          args,
        })
      )[0].result;
    const check = async () => {
      const [t] = await chrome.tabs.query({
        active: true,
        windowId: tab.windowId,
      });
      if (t?.id !== tab.id || t.url !== tab.url)
        throw Error("Page changed. Retry capture.");
    };
    const canvas = document.createElement("canvas"),
      ctx = canvas.getContext("2d");
    const start = full
      ? await invoke(() => ({
          x: scrollX,
          y: scrollY,
          h: innerHeight,
          w: innerWidth,
          total: Math.max(
            innerHeight,
            document.documentElement.scrollHeight,
            document.body?.scrollHeight || 0,
          ),
        }))
      : null;
    if (start)
      restore = () =>
        invoke(
          (x, y) => scrollTo({ left: x, top: y, behavior: "instant" }),
          start.x,
          start.y,
        );
    const count = start ? Math.ceil(start.total / start.h) : 1;
    if (count > 50) throw Error("Page too long. Capture smaller sections.");
    let scale;
    for (let i = 0; i < count; i++) {
      $("status").textContent = "Capturing " + (i + 1) + " of " + count;
      await check();
      let y = 0;
      if (start) {
        const target = Math.min(start.h * i, start.total - start.h);
        await invoke(
          (top) => scrollTo({ top, left: 0, behavior: "instant" }),
          target,
        );
        await sleep(i ? 580 : 240);
        const pos = await invoke(() => ({
          y: scrollY,
          h: innerHeight,
          w: innerWidth,
        }));
        if (
          Math.abs(pos.y - target) > 1 ||
          pos.h !== start.h ||
          pos.w !== start.w
        )
          throw Error("Page moved or resized. Try visible area.");
        y = pos.y;
      }
      await check();
      const png = await chrome.tabs.captureVisibleTab(tab.windowId, {
        format: "png",
      });
      await check();
      const img = await createImageBitmap(await (await fetch(png)).blob());
      if (!i) {
        scale = start ? img.height / start.h : 1;
        const height = start ? Math.round(start.total * scale) : img.height;
        if (height > 32000 || img.width * height > 45000000)
          throw Error("Image too large. Reduce zoom or use visible area.");
        canvas.width = img.width;
        canvas.height = height;
      }
      const offset = Math.round(y * scale),
        skip = start ? Math.max(0, i * img.height - offset) : 0;
      ctx.drawImage(
        img,
        0,
        skip,
        img.width,
        img.height - skip,
        0,
        offset + skip,
        img.width,
        img.height - skip,
      );
      img.close();
    }
    if (restore) {
      await restore();
      restore = null;
    }
    const blob = await new Promise((r) => canvas.toBlob(r));
    if (!blob) throw Error("Capture failed");
    const key = crypto.randomUUID();
    await transfer(key, blob);
    await edit(key);
  } catch (e) {
    $("status").textContent = e.message || "Try a normal web page.";
  } finally {
    if (restore) await restore().catch(() => {});
    document.querySelectorAll("button").forEach((b) => (b.disabled = false));
  }
}
$("full").onclick = () => capture(true);
$("view").onclick = () => capture(false);
