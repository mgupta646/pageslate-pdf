export async function transfer(key, blob) {
  const db = await new Promise((resolve, reject) => {
    const r = indexedDB.open("pageslate", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("frames");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("frames", "readwrite"),
        s = tx.objectStore("frames");
      let result;
      if (blob) {
        s.clear();
        s.put(blob, key);
      } else {
        const req = s.get(key);
        req.onsuccess = () => {
          result = req.result;
          s.delete(key);
        };
      }
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
