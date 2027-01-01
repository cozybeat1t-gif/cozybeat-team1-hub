let memViews = {
  startedAt: "2027-01-01",
  totalViews: 0,
  devices: {},
  byDate: {},
  byActor: {},
  recent: []
};

const VIEW_PREFIX = "t1-hub-views-v1-";

function getKstDateStr(dateObj = new Date()) {
  try {
    return new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Asia/Seoul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(dateObj);
  } catch {
    return dateObj.toISOString().slice(0, 10);
  }
}

async function loadViewsData(hasBlob) {
  if (!hasBlob) return memViews;
  try {
    const { list } = await import("@vercel/blob");
    const { blobs } = await list({ prefix: VIEW_PREFIX });
    if (blobs && blobs.length > 0) {
      blobs.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
      const r = await fetch(blobs[0].url, { cache: "no-store" });
      if (r.ok) {
        const parsed = await r.json();
        memViews = {
          startedAt: parsed.startedAt || "2027-01-01",
          totalViews: Number(parsed.totalViews) || 0,
          devices: parsed.devices || {},
          byDate: parsed.byDate || {},
          byActor: parsed.byActor || {},
          recent: Array.isArray(parsed.recent) ? parsed.recent : []
        };
      }
    }
  } catch {}
  return memViews;
}

async function saveViewsData(hasBlob, payload) {
  memViews = payload;
  if (!hasBlob) return "memory";
  const { put, list, del } = await import("@vercel/blob");
  const { blobs: oldBlobs } = await list({ prefix: VIEW_PREFIX });
  const created = await put(`${VIEW_PREFIX}${Date.now()}.json`, JSON.stringify(payload), {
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
  return "vercel-blob";
}

function summarize(data) {
  return {
    ok: true,
    startedAt: data.startedAt || "2027-01-01",
    totalViews: Number(data.totalViews) || 0,
    uniqueDevices: Object.keys(data.devices || {}).length,
    byDate: data.byDate || {},
    byActor: data.byActor || {},
    recent: (data.recent || []).slice(0, 30)
  };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  const hasBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

  if (req.method === "GET") {
    const data = await loadViewsData(hasBlob);
    return res.status(200).json(summarize(data));
  }

  if (req.method === "POST") {
    try {
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
      const data = await loadViewsData(hasBlob);
      const now = new Date();
      const nowIso = now.toISOString();
      const kstDate = getKstDateStr(now);
      const vid = String(body.vid || "").slice(0, 64);
      const rawActor = String(body.actor || "").trim().slice(0, 24);
      const actorKey = rawActor || "팀원 (이름 선택 전)";
      const isHit = body.hit !== false;

      if (vid) {
        const prevDev = data.devices[vid] || { count: 0, firstAt: nowIso };
        if (isHit) prevDev.count = (Number(prevDev.count) || 0) + 1;
        prevDev.lastAt = nowIso;
        if (rawActor) prevDev.actor = rawActor;
        data.devices[vid] = prevDev;
      }

      if (isHit) {
        data.totalViews = (Number(data.totalViews) || 0) + 1;
        data.byDate[kstDate] = (Number(data.byDate[kstDate]) || 0) + 1;
        const prevAct = data.byActor[actorKey] || { count: 0 };
        prevAct.count = (Number(prevAct.count) || 0) + 1;
        prevAct.lastAt = nowIso;
        data.byActor[actorKey] = prevAct;
        data.recent.unshift({ actor: actorKey, at: nowIso, date: kstDate });
        if (data.recent.length > 50) data.recent.length = 50;
      } else if (rawActor) {
        const prevAct = data.byActor[rawActor] || { count: 0 };
        if (!prevAct.count) prevAct.count = 1;
        prevAct.lastAt = nowIso;
        data.byActor[rawActor] = prevAct;
      }

      const storage = await saveViewsData(hasBlob, data);
      return res.status(200).json({ ...summarize(data), storage });
    } catch (err) {
      return res.status(400).json({ ok: false, error: String(err.message || err) });
    }
  }

  return res.status(405).json({ ok: false, error: "Method Not Allowed" });
}
