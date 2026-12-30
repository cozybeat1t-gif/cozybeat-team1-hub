// Slack PD Notice Inbox API (Supports: 1. Slack API 24h auto-pull, 2. Zapier/Slack Webhook POST, 3. Team manual notice & shared [✓ 해결] dismissal)
const CFG_PREFIX = "t1-slack-cfg-";
const STORE_PREFIX = "t1-slack-store-";

let memCfg = {
  token: process.env.SLACK_BOT_TOKEN || "",
  channels: "C0CN816EPHQ", // 기본 코지비트 프로젝트 채널
  pdKeyword: "박정근,PD,피디",
  hours: 24,
  filterPdOnly: true
};

let memStore = {
  items: [], // { id, source, author, channelName, summary, text, tsIso, permalink }
  resolved: {}, // { [id]: { by, at } }
  lastCheckedAt: ""
};

function autoBulletSummary(rawText) {
  const txt = String(rawText || "").trim();
  if (!txt) return "";
  const lines = txt.split(/\n+/).map(l => l.replace(/^[•\-\*]\s*/, "").trim()).filter(Boolean);
  if (lines.length === 1 && lines[0].length <= 82) {
    return "• " + lines[0];
  }
  const picked = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Skip pure greeting lines if more lines follow
    if (i === 0 && lines.length > 1 && /^(안녕하세요|은혜\s*님|팀원분들|연말이라\s*기업)/.test(line) && line.length < 55) {
      if (/문의\s*주신|확정/.test(line)) {
        // keep short header merged or skip
        continue;
      }
    }
    if (/^\d+[\)\.]\s*/.test(line) && lines[i + 1] && line.length < 28) {
      const merged = `${line} — ${lines[i + 1]}`;
      picked.push("• " + (merged.length > 68 ? merged.slice(0, 66) + "…" : merged));
      i++;
      continue;
    }
    picked.push("• " + (line.length > 68 ? line.slice(0, 66) + "…" : line));
    if (picked.length >= 4) break;
  }
  return (picked.length ? picked : ["• " + (txt.slice(0, 66) + (txt.length > 66 ? "…" : ""))]).join("\n");
}

async function loadBlobJson(prefix, fallback) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return fallback;
  try {
    const { list } = await import("@vercel/blob");
    const { blobs } = await list({ prefix });
    if (!blobs || !blobs.length) return fallback;
    blobs.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
    const r = await fetch(blobs[0].url, { cache: "no-store" });
    if (r.ok) return await r.json();
  } catch {}
  return fallback;
}

async function saveBlobJson(prefix, data) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return;
  try {
    const { put, list, del } = await import("@vercel/blob");
    const { blobs: old } = await list({ prefix });
    const created = await put(`${prefix}${Date.now()}.json`, JSON.stringify(data), {
      access: "public",
      addRandomSuffix: true,
      contentType: "application/json"
    });
    const toDel = (old || []).map(b => b.url).filter(u => u !== created.url);
    if (toDel.length) await del(toDel).catch(() => {});
  } catch {}
}

function cleanSlackText(raw, userMap) {
  return String(raw || "")
    .replace(/<!channel>/g, "@채널")
    .replace(/<!here>/g, "@여기")
    .replace(/<@([A-Z0-9]+)>/g, (_, uid) => "@" + (userMap[uid] || "팀원"))
    .replace(/<(https?:\/\/[^|>]+)\|([^>]+)>/g, "$2 ($1)")
    .replace(/<(https?:\/\/[^>]+)>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

async function slackApi(token, method, params = {}) {
  const qs = new URLSearchParams(params).toString();
  const url = `https://slack.com/api/${method}${qs ? "?" + qs : ""}`;
  const r = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return await r.json();
}

async function pullRecentSlackNotices(cfg) {
  if (!cfg.token) return { ok: false, items: [] };
  const channelList = String(cfg.channels || "")
    .split(/[\s,]+/)
    .map(s => s.trim())
    .filter(Boolean);
  if (!channelList.length) return { ok: true, items: [] };

  const hours = Math.max(1, Math.min(168, Number(cfg.hours) || 24));
  const oldestSec = ((Date.now() - hours * 3600 * 1000) / 1000).toFixed(3);
  const kwList = String(cfg.pdKeyword || "박정근,PD,피디")
    .split(",")
    .map(s => s.trim().toLowerCase())
    .filter(Boolean);

  const userCache = {};
  async function resolveUserName(uid) {
    if (!uid) return "슬랙 공지";
    if (userCache[uid]) return userCache[uid];
    const info = await slackApi(cfg.token, "users.info", { user: uid }).catch(() => null);
    if (info && info.ok && info.user) {
      const name = info.user.profile?.display_name || info.user.real_name || info.user.name || uid;
      const real = info.user.real_name || "";
      userCache[uid] = real && real !== name ? `${name} (${real})` : name;
    } else {
      userCache[uid] = uid;
    }
    return userCache[uid];
  }

  let teamDomain = "5-hba1856";
  const authInfo = await slackApi(cfg.token, "auth.test").catch(() => null);
  if (!authInfo || !authInfo.ok) {
    throw new Error(authInfo?.error || "슬랙 토큰 인증에 실패했습니다.");
  }
  if (authInfo.url) {
    const m = authInfo.url.match(/https?:\/\/([^.]+)\.slack\.com/);
    if (m) teamDomain = m[1];
  }

  const fetchedItems = [];
  for (const ch of channelList) {
    const [chInfo, hist] = await Promise.all([
      slackApi(cfg.token, "conversations.info", { channel: ch }).catch(() => null),
      slackApi(cfg.token, "conversations.history", { channel: ch, oldest: oldestSec, limit: "40" })
    ]);
    if (!hist || !hist.ok) {
      if (hist?.error === "not_in_channel") {
        throw new Error(`슬랙 채널(${ch})에 봇이 초대되지 않았습니다. 채널에서 /invite @앱이름 을 실행해 주세요.`);
      }
      throw new Error(`슬랙 채널(${ch}) 조회 오류: ${hist?.error || "권한 확인 필요"}`);
    }
    const chName = chInfo?.ok && chInfo.channel?.name ? `#${chInfo.channel.name}` : ch;
    const msgs = (hist.messages || []).filter(m => m.type === "message" && !m.subtype && m.text);

    for (const m of msgs) {
      const authorName = await resolveUserName(m.user);
      const authorLower = authorName.toLowerCase();
      const isPd = kwList.length === 0 || kwList.some(k => authorLower.includes(k));
      if (cfg.filterPdOnly && !isPd) continue;

      const tsClean = String(m.ts || "").replace(".", "");
      const permalink = `https://${teamDomain}.slack.com/archives/${ch}/p${tsClean}`;
      const tsIso = new Date(parseFloat(m.ts) * 1000).toISOString();

      fetchedItems.push({
        id: `slk_${ch}_${m.ts}`,
        source: "slack-api",
        author: authorName,
        channelName: chName,
        text: cleanSlackText(m.text, userCache),
        tsIso,
        permalink
      });
    }
  }

  return { ok: true, items: fetchedItems };
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method === "OPTIONS") return res.status(200).end();

  try {
    const cfg = await loadBlobJson(CFG_PREFIX, memCfg);
    memCfg = { ...memCfg, ...cfg };
    const store = await loadBlobJson(STORE_PREFIX, memStore);
    memStore = {
      items: Array.isArray(store?.items) ? store.items : [],
      resolved: (store?.resolved && typeof store.resolved === "object") ? store.resolved : {},
      lastCheckedAt: store?.lastCheckedAt || ""
    };

    if (req.method === "GET") {
      let apiItems = [];
      let apiError = "";
      if (memCfg.token) {
        try {
          const pulled = await pullRecentSlackNotices(memCfg);
          apiItems = pulled.items || [];
        } catch (e) {
          apiError = String(e.message || e);
        }
      }

      // Merge apiItems + store.items (webhook / manual), deduplicating by id
      const map = new Map();
      [...apiItems, ...memStore.items].forEach(it => {
        if (it && it.id) map.set(it.id, it);
      });

      const allNotices = Array.from(map.values())
        .sort((a, b) => String(b.tsIso || "").localeCompare(String(a.tsIso || "")))
        .map(it => ({
          ...it,
          summary: it.summary || autoBulletSummary(it.text),
          resolved: Boolean(memStore.resolved[it.id]),
          resolvedMeta: memStore.resolved[it.id] || null
        }));

      return res.status(200).json({
        ok: true,
        connected: Boolean(memCfg.token) && !apiError,
        hasToken: Boolean(memCfg.token),
        channels: memCfg.channels,
        pdKeyword: memCfg.pdKeyword,
        hours: memCfg.hours || 24,
        filterPdOnly: memCfg.filterPdOnly !== false,
        apiError,
        lastCheckedAt: memStore.lastCheckedAt || "",
        webhookUrl: "https://cozybeat-team1-hub.vercel.app/api/slack",
        notices: allNotices
      });
    }

    if (req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;

      // 1) Slack Events API challenge verification
      if (body?.type === "url_verification" && body?.challenge) {
        return res.status(200).json({ challenge: body.challenge });
      }

      // 2) Slack Events API event_callback OR Zapier / Slack Workflow Webhook push
      if (body?.type === "event_callback" && body?.event?.type === "message" && body.event.text && !body.event.subtype) {
        const ev = body.event;
        const id = `slk_${ev.channel || "ch"}_${ev.ts || Date.now()}`;
        if (!memStore.items.some(x => x.id === id)) {
          memStore.items.unshift({
            id,
            source: "slack-event",
            author: body.author_name || "PD님 슬랙 공지",
            channelName: ev.channel || "#슬랙",
            text: cleanSlackText(ev.text, {}),
            tsIso: ev.ts ? new Date(parseFloat(ev.ts) * 1000).toISOString() : new Date().toISOString(),
            permalink: ""
          });
          if (memStore.items.length > 100) memStore.items.length = 100;
          await saveBlobJson(STORE_PREFIX, memStore);
        }
        return res.status(200).json({ ok: true });
      }

      if (body?.action === "heartbeat") {
        memStore.lastCheckedAt = new Date().toISOString();
        await saveBlobJson(STORE_PREFIX, memStore);
        return res.status(200).json({ ok: true, lastCheckedAt: memStore.lastCheckedAt });
      }

      if (body?.action === "webhook" || (!body?.action && body?.text)) {
        const author = String(body.author || body.user_name || "박정근 PD").trim();
        const kwList = String(memCfg.pdKeyword || "박정근,PD,피디").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
        if (body.onlyPd && kwList.length && !kwList.some(k => author.toLowerCase().includes(k))) {
          return res.status(200).json({ ok: true, skipped: "not_pd" });
        }
        const permalink = String(body.permalink || body.link || "").trim();
        const text = String(body.text || "").trim();
        const summary = String(body.summary || "").trim() || autoBulletSummary(text);
        const existingIdx = permalink ? memStore.items.findIndex(x => x.permalink === permalink) : -1;
        if (existingIdx >= 0) {
          memStore.items[existingIdx] = {
            ...memStore.items[existingIdx],
            author,
            channelName: String(body.channel || memStore.items[existingIdx].channelName || "#슬랙 공지"),
            summary,
            text,
            tsIso: body.tsIso || memStore.items[existingIdx].tsIso
          };
          memStore.lastCheckedAt = new Date().toISOString();
          await saveBlobJson(STORE_PREFIX, memStore);
          return res.status(200).json({ ok: true, id: memStore.items[existingIdx].id, updated: true });
        }
        const id = body.id || `wh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        memStore.items.unshift({
          id,
          source: body.source || "slack-webhook",
          author,
          channelName: String(body.channel || "#슬랙 공지"),
          summary,
          text,
          tsIso: body.tsIso || new Date().toISOString(),
          permalink
        });
        memStore.lastCheckedAt = new Date().toISOString();
        if (memStore.items.length > 100) memStore.items.length = 100;
        await saveBlobJson(STORE_PREFIX, memStore);
        return res.status(200).json({ ok: true, id });
      }

      // 3) Connect Slack API Token
      if (body?.action === "connect") {
        const nextCfg = {
          token: body.token ? String(body.token).trim() : memCfg.token,
          channels: String(body.channels || memCfg.channels || "C0CN816EPHQ").trim(),
          pdKeyword: String(body.pdKeyword ?? memCfg.pdKeyword ?? "박정근,PD,피디").trim(),
          hours: Number(body.hours) || 24,
          filterPdOnly: body.filterPdOnly !== false
        };
        if (!nextCfg.token) {
          throw new Error("슬랙 API 토큰(xoxb-... 또는 xoxp-...)을 입력해 주세요.");
        }
        const testPull = await pullRecentSlackNotices(nextCfg);
        memCfg = nextCfg;
        await saveBlobJson(CFG_PREFIX, memCfg);
        return res.status(200).json({ ok: true, connected: true, pulledCount: testPull.items.length });
      }

      // 4) Add or upsert manual / pasted PD notice or team notice
      if (body?.action === "add_notice") {
        const text = String(body.text || "").trim();
        if (!text) throw new Error("공지 원문을 입력해 주세요.");
        const permalink = String(body.permalink || "").trim();
        const summary = String(body.summary || "").trim() || autoBulletSummary(text);
        const existingIdx = permalink ? memStore.items.findIndex(x => x.permalink === permalink) : -1;
        if (existingIdx >= 0) {
          memStore.items[existingIdx] = {
            ...memStore.items[existingIdx],
            author: String(body.author || memStore.items[existingIdx].author || "박정근 PD").trim(),
            channelName: String(body.channelName || memStore.items[existingIdx].channelName || "#슬랙 공지").trim(),
            summary,
            text,
            tsIso: body.tsIso || memStore.items[existingIdx].tsIso
          };
          memStore.lastCheckedAt = new Date().toISOString();
          await saveBlobJson(STORE_PREFIX, memStore);
          return res.status(200).json({ ok: true, item: memStore.items[existingIdx], updated: true });
        }
        const item = {
          id: "ntc_" + Date.now(),
          source: body.source || "manual",
          author: String(body.author || "박정근 PD").trim(),
          channelName: String(body.channelName || "#프로젝트 공지").trim(),
          summary,
          text,
          tsIso: body.tsIso || new Date().toISOString(),
          permalink
        };
        memStore.items.unshift(item);
        if (memStore.items.length > 100) memStore.items.length = 100;
        await saveBlobJson(STORE_PREFIX, memStore);
        return res.status(200).json({ ok: true, item });
      }

      // 5) Resolve / Unresolve a notice ([✓ 해결] button!)
      if (body?.action === "resolve" && body?.id) {
        if (body.resolved) {
          memStore.resolved[body.id] = {
            by: String(body.actor || "1팀"),
            at: new Date().toISOString()
          };
        } else {
          delete memStore.resolved[body.id];
        }
        await saveBlobJson(STORE_PREFIX, memStore);
        return res.status(200).json({ ok: true });
      }

      // 6) Delete a custom/manual notice permanently
      if (body?.action === "delete_notice" && body?.id) {
        memStore.items = memStore.items.filter(x => x.id !== body.id);
        delete memStore.resolved[body.id];
        await saveBlobJson(STORE_PREFIX, memStore);
        return res.status(200).json({ ok: true });
      }
    }

    return res.status(400).json({ ok: false, error: "지원하지 않는 요청입니다." });
  } catch (err) {
    return res.status(200).json({ ok: false, error: String(err.message || err) });
  }
}
