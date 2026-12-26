let memEvents = [];
const PREFIX = "t1-hub-events-";

function summarize(events) {
  const byVariant = {};
  for (const ev of events) {
    const v = ev.variant || "master";
    if (!byVariant[v]) {
      byVariant[v] = { variant: v, sessions: new Set(), engaged: new Set(), ctaSessions: new Set(), ctaClicks: 0, sections: {}, ctas: {} };
    }
    const b = byVariant[v];
    const sid = ev.session_id || ("anon_" + ev.ts);
    if (ev.event === "bridge_page_view") b.sessions.add(sid);
    if (ev.event === "engaged_10s") { b.sessions.add(sid); b.engaged.add(sid); }
    if (ev.event === "section_view") {
      b.sessions.add(sid);
      const k = ev.section_id || "unknown";
      if (!b.sections[k]) b.sections[k] = { id: k, name: ev.section_name || k, sessions: new Set() };
      b.sections[k].sessions.add(sid);
    }
    if (ev.event === "cta_click") {
      b.sessions.add(sid);
      b.ctaSessions.add(sid);
      b.ctaClicks += 1;
      const ck = ev.cta_id || "cta";
      b.ctas[ck] = (b.ctas[ck] || 0) + 1;
    }
  }
  return Object.values(byVariant).map(b => {
    const total = b.sessions.size || 1;
    return {
      variant: b.variant,
      visitors: b.sessions.size,
      engaged10s: b.engaged.size,
      stay10sRate: b.sessions.size ? Math.round((b.engaged.size / total) * 100) : 0,
      bounce10sRate: b.sessions.size ? Math.max(0, 100 - Math.round((b.engaged.size / total) * 100)) : 0,
      ctaUniqueUsers: b.ctaSessions.size,
      ctaClicks: b.ctaClicks,
      ctaRate: b.sessions.size ? Math.round((b.ctaSessions.size / total) * 100) : 0,
      ctas: b.ctas,
      sections: Object.values(b.sections).map(s => ({
        id: s.id, name: s.name, count: s.sessions.size, rate: Math.round((s.sessions.size / total) * 100)
      }))
    };
  });
}

async function loadBlobEvents() {
  const { list } = await import("@vercel/blob");
  const { blobs } = await list({ prefix: PREFIX });
  if (!blobs || blobs.length === 0) return [];
  blobs.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
  const r = await fetch(blobs[0].url, { cache: "no-store" });
  return r.ok ? await r.json() : [];
}

async function saveBlobEvents(events) {
  const { put, list, del } = await import("@vercel/blob");
  const { blobs: oldBlobs } = await list({ prefix: PREFIX });
  await put(`${PREFIX}${Date.now()}.json`, JSON.stringify(events), {
    access: "public",
    addRandomSuffix: false,
    contentType: "application/json"
  });
  if (oldBlobs && oldBlobs.length > 0) {
    await del(oldBlobs.map(b => b.url)).catch(() => {});
  }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  const hasBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

  if (req.method === "GET") {
    let events = memEvents;
    if (hasBlob) {
      try { events = await loadBlobEvents(); } catch {}
    }
    return res.status(200).json({
      ok: true,
      storage: hasBlob ? "vercel-blob" : "memory",
      ga4MeasurementId: "G-M5NJC0P4W8",
      gtmId: "GTM-MKG49CLL",
      totalEvents: events.length,
      recent: events.slice(-15).reverse(),
      summary: summarize(events)
    });
  }

  if (req.method === "POST") {
    try {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      if (body?.action === "reset") {
        memEvents = [];
        if (hasBlob) await saveBlobEvents([]);
        return res.status(200).json({ ok: true, reset: true });
      }
      let events = memEvents;
      if (hasBlob) {
        try { events = await loadBlobEvents(); } catch { events = []; }
      }
      events.push({ ...body, ts: new Date().toISOString() });
      if (events.length > 2000) events.splice(0, events.length - 2000);
      memEvents = events;
      if (hasBlob) await saveBlobEvents(events);
      return res.status(200).json({ ok: true });
    } catch (err) {
      return res.status(400).json({ ok: false, error: String(err.message || err) });
    }
  }
  return res.status(405).json({ ok: false });
}
