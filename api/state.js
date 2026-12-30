let memoryPayload = null;
const PREFIX = "t1-hub-v2-state-";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  const hasBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

  if (req.method === "GET") {
    if (hasBlob) {
      try {
        const { list } = await import("@vercel/blob");
        const { blobs } = await list({ prefix: PREFIX });
        if (blobs && blobs.length > 0) {
          blobs.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
          const r = await fetch(blobs[0].url, { cache: "no-store" });
          if (r.ok) {
            const data = await r.json();
            return res.status(200).json({ ok: true, storage: "vercel-blob", ...data });
          }
        }
        return res.status(200).json({ ok: true, storage: "vercel-blob", state: null });
      } catch (err) {
        return res.status(200).json({
          ok: true,
          storage: "memory-fallback",
          blobError: String(err.message || err),
          ...(memoryPayload || { state: null })
        });
      }
    }
    return res.status(200).json({ ok: true, storage: "memory", ...(memoryPayload || { state: null }) });
  }

  if (req.method === "POST") {
    try {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      const statePayload = {
        updatedAt: new Date().toISOString(),
        lastActor: String(body?.actor || "1팀"),
        state: body?.state || null
      };
      memoryPayload = statePayload;

      if (hasBlob) {
        const { put, list, del } = await import("@vercel/blob");
        const { blobs: oldBlobs } = await list({ prefix: PREFIX });
        const created = await put(`${PREFIX}${Date.now()}.json`, JSON.stringify(statePayload), {
          access: "public",
          addRandomSuffix: true,
          contentType: "application/json"
        });
        if (oldBlobs && oldBlobs.length > 0) {
          const toDelete = oldBlobs.map(b => b.url).filter(u => u !== created.url);
          if (toDelete.length > 0) {
            await del(toDelete).catch(() => {});
          }
        }
        return res.status(200).json({
          ok: true,
          storage: "vercel-blob",
          updatedAt: statePayload.updatedAt,
          lastActor: statePayload.lastActor
        });
      }

      return res.status(200).json({
        ok: true,
        storage: "memory",
        updatedAt: statePayload.updatedAt,
        lastActor: statePayload.lastActor
      });
    } catch (err) {
      return res.status(400).json({ ok: false, error: String(err.message || err) });
    }
  }

  return res.status(405).json({ ok: false, error: "Method Not Allowed" });
}
