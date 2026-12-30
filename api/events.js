import { isAllowed } from "../hub-auth.js";

let memEvents = [];
const SNAP_PREFIX = "t1-ev2-snap-";
const CHUNK_PREFIX = "t1-ev2-chunk-";
const ALL_PREFIX = "t1-ev2-";

const CTA_LABELS = {
  review_basic: "① 리뷰 직후 구매 CTA (s03)",
  recommend_basic: "② 추천대상 직후 구매 CTA (s09)",
  point_basic: "③ 특장점 직후 구매 CTA (s13)",
  refill_gelpad: "④ 리필 겔패드 추가구매 CTA (s14)",
  pick_basic: "⑤ 비교표 본품 구매 CTA (s17)",
  pick_mini: "⑥ 비교표 미니 구매 CTA (s17)",
  sticky_basic: "⑦ 하단 고정 구매 바 (상시)"
};

function normalizeVariant(raw) {
  const s = String(raw || "").toLowerCase();
  if (s.startsWith("b") || s.includes("trust") || s.includes("chair")) return "B";
  return "A";
}

function detectRoundId(ev) {
  const c = String(ev?.ab_round || ev?.utm_campaign || "").toLowerCase();
  if (c.includes("round5") || c.includes("r5") || c.includes("5차")) return "r5";
  if (c.includes("round4") || c.includes("r4") || c.includes("4차")) return "r4";
  if (c.includes("round3") || c.includes("r3") || c.includes("3차")) return "r3";
  if (c.includes("round2") || c.includes("r2") || c.includes("2차")) return "r2";
  return "r1";
}

function isTeamTestEvent(ev) {
  const src = String(ev.utm_source || "").toLowerCase();
  return src === "team_test" || Boolean(ev.is_debug);
}

function buildSummary(events) {
  const mkBucket = v => ({
    variant: v,
    sessions: new Set(),
    visitors: new Set(),
    engaged10s: new Set(),
    bounced10s: new Set(),
    scrollDepths: { 25: new Set(), 40: new Set(), 50: new Set(), 70: new Set(), 80: new Set(), 100: new Set() },
    ctaSessions: new Set(),
    ctaTotalClicks: 0,
    ctas: {},
    videoClicks: 0,
    staySum: 0,
    stayCount: 0,
    sections: {}
  });

  const buckets = { A: mkBucket("A"), B: mkBucket("B") };
  const utmMap = {};

  for (const ev of events) {
    if (!ev || !ev.event) continue;
    const v = normalizeVariant(ev.ab_variant || ev.variant);
    const b = buckets[v];
    const sid = ev.session_id || `${v}_${ev.visitor_id || "anon"}_${String(ev.ts || "").slice(0, 15)}`;
    const vid = ev.visitor_id || sid;

    b.sessions.add(sid);
    b.visitors.add(vid);

    const utmKey = `${v}::${ev.utm_content || (v === "A" ? "direct_a" : "direct_b")}::${ev.utm_source || "(direct)"}`;
    if (!utmMap[utmKey]) {
      utmMap[utmKey] = {
        variant: v,
        utm_content: ev.utm_content || (v === "A" ? "direct_a" : "direct_b"),
        utm_source: ev.utm_source || "(direct)",
        sessions: new Set(),
        engaged10s: new Set(),
        scroll40: new Set(),
        ctaSessions: new Set()
      };
    }
    const u = utmMap[utmKey];
    u.sessions.add(sid);

    if (ev.event === "engaged_10s") {
      b.engaged10s.add(sid);
      u.engaged10s.add(sid);
    } else if (ev.event === "bounce_under_10s") {
      b.bounced10s.add(sid);
    } else if (ev.event === "scroll_depth") {
      const pct = Number(ev.percent_scrolled) || 0;
      [25, 40, 50, 70, 80, 100].forEach(m => {
        if (pct >= m) b.scrollDepths[m].add(sid);
      });
      if (pct >= 40) u.scroll40.add(sid);
    } else if (ev.event === "section_view" && ev.section_id) {
      const secId = ev.section_id;
      if (!b.sections[secId]) {
        b.sections[secId] = { id: secId, name: ev.section_name || secId, sessions: new Set() };
      }
      b.sections[secId].sessions.add(sid);
    } else if (ev.event === "cta_click" || ev.event === "cta_click_unique") {
      b.ctaSessions.add(sid);
      u.ctaSessions.add(sid);
      if (ev.event === "cta_click") {
        b.ctaTotalClicks += 1;
        const cid = ev.cta_id || "sticky_basic";
        b.ctas[cid] = (b.ctas[cid] || 0) + 1;
      }
    } else if (ev.event === "video_click") {
      b.videoClicks += 1;
    } else if (ev.event === "page_exit_stay") {
      const sec = Number(ev.stay_seconds);
      if (!Number.isNaN(sec) && sec >= 0 && sec < 3600) {
        b.staySum += sec;
        b.stayCount += 1;
      }
      if (ev.engaged_10s) {
        b.engaged10s.add(sid);
        u.engaged10s.add(sid);
      }
      if (Number(ev.max_scroll_pct) >= 40) {
        b.scrollDepths[40].add(sid);
        u.scroll40.add(sid);
      }
    }
  }

  const formatBucket = b => {
    const n = b.sessions.size;
    const pct = cnt => (n > 0 ? Math.round((cnt / n) * 1000) / 10 : 0);
    const stayRate = pct(b.engaged10s.size);
    const bounceRate = n > 0 ? Math.round((100 - stayRate) * 10) / 10 : 0;

    const ctaBreakdown = Object.keys(CTA_LABELS).map(cid => ({
      id: cid,
      label: CTA_LABELS[cid],
      clicks: b.ctas[cid] || 0
    }));
    Object.keys(b.ctas).forEach(cid => {
      if (!CTA_LABELS[cid]) ctaBreakdown.push({ id: cid, label: cid, clicks: b.ctas[cid] });
    });

    const sectionList = Object.values(b.sections)
      .map(s => ({ id: s.id, name: s.name, count: s.sessions.size, rate: pct(s.sessions.size) }))
      .sort((x, y) => x.id.localeCompare(y.id, undefined, { numeric: true }));

    return {
      variant: b.variant,
      sessions: n,
      uniqueVisitors: b.visitors.size,
      engaged10s: b.engaged10s.size,
      stay10sRate: stayRate,
      bounce10sRate: bounceRate,
      scroll40Count: b.scrollDepths[40].size,
      scroll40Rate: pct(b.scrollDepths[40].size),
      scrollLadder: [25, 40, 50, 70, 80, 100].map(m => ({
        milestone: m,
        count: b.scrollDepths[m].size,
        rate: pct(b.scrollDepths[m].size)
      })),
      ctaUniqueSessions: b.ctaSessions.size,
      ctaTotalClicks: b.ctaTotalClicks,
      ctaRate: pct(b.ctaSessions.size),
      ctaBreakdown,
      videoClicks: b.videoClicks,
      avgStaySec: b.stayCount > 0 ? Math.round(b.staySum / b.stayCount) : 0,
      sections: sectionList
    };
  };

  const utmRows = Object.values(utmMap).map(u => {
    const n = u.sessions.size;
    const pct = cnt => (n > 0 ? Math.round((cnt / n) * 1000) / 10 : 0);
    return {
      variant: u.variant,
      utm_content: u.utm_content,
      utm_source: u.utm_source,
      sessions: n,
      bounce10sRate: n > 0 ? Math.round((100 - pct(u.engaged10s.size)) * 10) / 10 : 0,
      scroll40Rate: pct(u.scroll40.size),
      ctaRate: pct(u.ctaSessions.size),
      ctaCount: u.ctaSessions.size
    };
  }).sort((a, b) => b.sessions - a.sessions);

  return {
    A: formatBucket(buckets.A),
    B: formatBucket(buckets.B),
    totalSessions: buckets.A.sessions.size + buckets.B.sessions.size,
    byUtm: utmRows
  };
}

function buildRoundPackage(events) {
  const customerEvents = events.filter(ev => !isTeamTestEvent(ev));
  const teamTestEvents = events.filter(ev => isTeamTestEvent(ev));
  return {
    counts: {
      all: events.length,
      customer: customerEvents.length,
      teamTest: teamTestEvents.length
    },
    customer: buildSummary(customerEvents),
    all: buildSummary(events),
    recent: events.slice(-20).reverse()
  };
}

async function loadAllBlobEvents() {
  const { list, put, del } = await import("@vercel/blob");
  const { blobs } = await list({ prefix: ALL_PREFIX });
  if (!blobs || blobs.length === 0) return [];

  const snaps = blobs.filter(b => b.pathname.startsWith(SNAP_PREFIX))
    .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
  const chunks = blobs.filter(b => b.pathname.startsWith(CHUNK_PREFIX))
    .sort((a, b) => new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime());

  const latestSnap = snaps[0] || null;
  const oldSnaps = snaps.slice(1);

  const toFetch = [...(latestSnap ? [latestSnap] : []), ...chunks];
  const fetchedArrays = await Promise.all(
    toFetch.map(b => fetch(b.url, { cache: "no-store" }).then(r => r.ok ? r.json() : []).catch(() => []))
  );

  const seenIds = new Set();
  const merged = [];
  for (const arr of fetchedArrays) {
    if (!Array.isArray(arr)) continue;
    for (const ev of arr) {
      if (!ev) continue;
      const eid = ev.eid || `${ev.session_id || ""}_${ev.event}_${ev.ts || ""}_${ev.percent_scrolled || ev.section_id || ev.cta_id || ""}`;
      if (seenIds.has(eid)) continue;
      seenIds.add(eid);
      merged.push({ ...ev, eid });
    }
  }

  merged.sort((a, b) => String(a.ts || "").localeCompare(String(b.ts || "")));
  const trimmed = merged.length > 5000 ? merged.slice(merged.length - 5000) : merged;

  if (chunks.length >= 10 || oldSnaps.length > 0) {
    try {
      const created = await put(`${SNAP_PREFIX}${Date.now()}.json`, JSON.stringify(trimmed), {
        access: "public",
        addRandomSuffix: true,
        contentType: "application/json"
      });
      if (created && created.url) {
        const urlsToDelete = [
          ...(latestSnap ? [latestSnap.url] : []),
          ...oldSnaps.map(s => s.url),
          ...chunks.map(c => c.url)
        ].filter(u => u !== created.url);
        if (urlsToDelete.length > 0) {
          await del(urlsToDelete).catch(() => {});
        }
      }
    } catch {}
  }

  return trimmed;
}

async function appendBlobChunk(batch) {
  const { put } = await import("@vercel/blob");
  await put(`${CHUNK_PREFIX}${Date.now()}.json`, JSON.stringify(batch), {
    access: "public",
    addRandomSuffix: true,
    contentType: "application/json"
  });
}

async function resetBlobsFilter(keepPredicate) {
  const { list, put, del } = await import("@vercel/blob");
  const current = await loadAllBlobEvents();
  const kept = current.filter(keepPredicate);
  const { blobs } = await list({ prefix: ALL_PREFIX });
  const created = await put(`${SNAP_PREFIX}${Date.now()}.json`, JSON.stringify(kept), {
    access: "public",
    addRandomSuffix: true,
    contentType: "application/json"
  });
  const toDel = (blobs || []).map(b => b.url).filter(u => u !== created.url);
  if (toDel.length) await del(toDel).catch(() => {});
  return kept.length;
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  const hasBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

  if (req.method === "GET") {
    let events = memEvents;
    if (hasBlob) {
      try { events = await loadAllBlobEvents(); } catch {}
    }

    const byRound = { r1: [], r2: [], r3: [], r4: [], r5: [] };
    for (const ev of events) {
      const rid = detectRoundId(ev);
      byRound[rid].push(ev);
    }

    const rounds = {
      r1: buildRoundPackage(byRound.r1),
      r2: buildRoundPackage(byRound.r2),
      r3: buildRoundPackage(byRound.r3),
      r4: buildRoundPackage(byRound.r4),
      r5: buildRoundPackage(byRound.r5)
    };

    const overall = buildRoundPackage(events);

    return res.status(200).json({
      ok: true,
      storage: hasBlob ? "vercel-blob" : "memory",
      ga4Id: "G-M5NJC0P4W8",
      gtmId: "GTM-MKG49CLL",
      ...overall,
      rounds
    });
  }

  if (req.method === "POST") {
    try {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      if (String(body?.action || "").startsWith("reset") && !(await isAllowed(req.headers.cookie, req.headers["x-hub-key"]))) {
        return res.status(401).json({ ok: false, error: "로그인이 필요해요" });
      }
      if (body?.action === "reset_team_test") {
        const targetRound = body?.round || "";
        const pred = ev => {
          if (!isTeamTestEvent(ev)) return true;
          if (targetRound && detectRoundId(ev) !== targetRound) return true;
          return false;
        };
        memEvents = memEvents.filter(pred);
        const remaining = hasBlob ? await resetBlobsFilter(pred) : memEvents.length;
        return res.status(200).json({ ok: true, remaining });
      }
      if (body?.action === "reset_all") {
        memEvents = [];
        if (hasBlob) await resetBlobsFilter(() => false);
        return res.status(200).json({ ok: true, remaining: 0 });
      }

      const rawItems = Array.isArray(body?.batch) ? body.batch : [body];
      const nowIso = new Date().toISOString();
      const validBatch = rawItems
        .filter(x => x && typeof x === "object" && x.event)
        .map((x, idx) => ({
          ...x,
          ts: x.ts || nowIso,
          eid: x.eid || `${x.session_id || "s"}_${x.event}_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`
        }));

      if (!validBatch.length) {
        return res.status(200).json({ ok: true, saved: 0 });
      }

      memEvents.push(...validBatch);
      if (memEvents.length > 5000) memEvents.splice(0, memEvents.length - 5000);

      if (hasBlob) {
        await appendBlobChunk(validBatch);
      }
      return res.status(200).json({ ok: true, saved: validBatch.length });
    } catch (err) {
      return res.status(400).json({ ok: false, error: String(err.message || err) });
    }
  }

  return res.status(405).json({ ok: false });
}
