// Shared Notion 2-way sync module (works in both local server.mjs and Vercel Serverless Function)
const NOTION_VERSION = "2022-06-28";
export const NOTION_IDS = {
  MAIN_PAGE: "434df026-f1f9-81f3-8c8c-d54b589144ed",
  TASKS_DB: "434df026-f1f9-8132-89a0-f432e6695ced",
  DOCS_DB: "434df026-f1f9-814d-841a-fc41255babe3"
};

function plainText(arr) {
  if (!Array.isArray(arr)) return "";
  return arr.map(x => x.plain_text || "").join("").trim();
}

async function notionReq(token, endpoint, method = "GET", body = null) {
  const res = await fetch(`https://api.notion.com/v1${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Notion-Version": NOTION_VERSION,
      "Content-Type": "application/json"
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || `Notion API 오류 (${res.status})`);
  }
  return json;
}

export async function pullFromNotion(token) {
  const [tasksRes, docsRes, blocksRes] = await Promise.all([
    notionReq(token, `/databases/${NOTION_IDS.TASKS_DB}/query`, "POST", { page_size: 100 }),
    notionReq(token, `/databases/${NOTION_IDS.DOCS_DB}/query`, "POST", { page_size: 100 }),
    notionReq(token, `/blocks/${NOTION_IDS.MAIN_PAGE}/children?page_size=50`, "GET").catch(() => null)
  ]);

  const tasks = (tasksRes.results || []).map(page => {
    const p = page.properties || {};
    const title = plainText(p["이름"]?.title);
    const dateVal = p["날짜"]?.date?.start ? p["날짜"].date.start.slice(0, 10) : "";
    const statusName = p["상태"]?.status?.name || p["상태"]?.select?.name || "할 일";
    const catName = p["구분"]?.select?.name || p["종류"]?.select?.name || "일정";
    const assignees = (p["담당"]?.multi_select || []).map(o => o.name);
    const note = plainText(p["출처"]?.rich_text);
    const link = p["링크"]?.url || "";
    return {
      id: "notion_" + page.id.replace(/-/g, ""),
      notionPageId: page.id,
      title,
      status: statusName,
      done: /완료|done/i.test(statusName),
      category: catName,
      date: dateVal,
      assignees: assignees.length ? assignees : ["1팀 전체"],
      note,
      link,
      notionUrl: page.url
    };
  }).filter(t => t.title).sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));

  const docs = (docsRes.results || []).map(page => {
    const p = page.properties || {};
    const title = plainText(p["자료"]?.title);
    const authors = (p["만든 사람"]?.multi_select || []).map(o => o.name);
    const week = p["주차"]?.select?.name || "";
    const category = p["분류"]?.select?.name || "팀 자료";
    const summaryText = plainText(p["한 줄 요약"]?.rich_text) || plainText(p["텍스트"]?.rich_text);
    let link = p["링크"]?.url || "";
    if (!link && summaryText) {
      const m = summaryText.match(/https?:\/\/[^\s)\]]+/);
      if (m) link = m[0];
    }
    const created = (page.created_time || "").slice(0, 10);
    return {
      id: "ndoc_" + page.id.replace(/-/g, ""),
      notionPageId: page.id,
      title,
      authors: authors.length ? authors : ["1팀"],
      week,
      category,
      summary: summaryText.slice(0, 100),
      status: p["상태"]?.select?.name || p["상태"]?.status?.name || "",
      date: created,
      link: link || page.url,
      notionUrl: page.url
    };
  }).filter(d => d.title);

  // Parse cumulative KPI table from main Notion page if available
  let kpiRows = null;
  if (blocksRes && Array.isArray(blocksRes.results)) {
    const tableBlock = blocksRes.results.find(b => b.type === "table");
    if (tableBlock) {
      try {
        const rowsRes = await notionReq(token, `/blocks/${tableBlock.id}/children?page_size=30`, "GET");
        const dataRows = (rowsRes.results || []).slice(1); // skip header row
        kpiRows = dataRows.map(r => (r.table_row?.cells || []).map(cell => plainText(cell))).filter(cells => cells.length >= 10 && cells[1]);
      } catch {}
    }
  }

  return { tasks, docs, kpiRows, syncedAt: new Date().toISOString() };
}

export async function pushTaskToggleToNotion(token, notionPageId, done) {
  const db = await notionReq(token, `/databases/${NOTION_IDS.TASKS_DB}`, "GET");
  const statusProp = db.properties?.["상태"];
  if (!statusProp) return;
  const targetVal = done ? "완료" : "할 일";
  let propPayload = null;
  if (statusProp.type === "status") {
    const opts = statusProp.status?.options || [];
    const match = opts.find(o => (done ? /완료|done/i.test(o.name) : /할 일|진행|전|todo/i.test(o.name))) || { name: targetVal };
    propPayload = { "상태": { status: { name: match.name } } };
  } else if (statusProp.type === "select") {
    propPayload = { "상태": { select: { name: targetVal } } };
  }
  if (propPayload) {
    await notionReq(token, `/pages/${notionPageId}`, "PATCH", { properties: propPayload });
  }
}

export async function createTaskInNotion(token, item) {
  const db = await notionReq(token, `/databases/${NOTION_IDS.TASKS_DB}`, "GET");
  const props = {
    "이름": { title: [{ text: { content: item.title } }] }
  };
  if (item.date && db.properties?.["날짜"]?.type === "date") {
    props["날짜"] = { date: { start: item.date } };
  }
  if (item.category && db.properties?.["구분"]?.type === "select") {
    props["구분"] = { select: { name: item.category } };
  }
  if (item.assignees?.length && db.properties?.["담당"]?.type === "multi_select") {
    props["담당"] = { multi_select: item.assignees.map(name => ({ name })) };
  }
  if (item.link && db.properties?.["링크"]?.type === "url") {
    props["링크"] = { url: item.link };
  }
  if (item.note && db.properties?.["출처"]?.type === "rich_text") {
    props["출처"] = { rich_text: [{ text: { content: item.note } }] };
  }
  const created = await notionReq(token, "/pages", "POST", {
    parent: { database_id: NOTION_IDS.TASKS_DB },
    properties: props
  });
  return created.id;
}

export async function createDocInNotion(token, doc) {
  const db = await notionReq(token, `/databases/${NOTION_IDS.DOCS_DB}`, "GET");
  const props = {
    "자료": { title: [{ text: { content: doc.title } }] }
  };
  if (doc.authors?.length && db.properties?.["만든 사람"]?.type === "multi_select") {
    props["만든 사람"] = { multi_select: doc.authors.map(name => ({ name })) };
  }
  if (doc.week && db.properties?.["주차"]?.type === "select") {
    props["주차"] = { select: { name: doc.week } };
  }
  if (doc.category && db.properties?.["분류"]?.type === "select") {
    props["분류"] = { select: { name: doc.category } };
  }
  if (doc.link && db.properties?.["링크"]?.type === "url") {
    props["링크"] = { url: doc.link };
  }
  if (doc.summary && db.properties?.["한 줄 요약"]?.type === "rich_text") {
    props["한 줄 요약"] = { rich_text: [{ text: { content: doc.summary } }] };
  }
  const created = await notionReq(token, "/pages", "POST", {
    parent: { database_id: NOTION_IDS.DOCS_DB },
    properties: props
  });
  return created.id;
}

// Vercel Serverless Handler
let memToken = process.env.NOTION_TOKEN || "";
const TOKEN_BLOB_PREFIX = "t1-notion-cfg-";

async function getStoredToken() {
  if (process.env.NOTION_TOKEN) return process.env.NOTION_TOKEN;
  if (memToken) return memToken;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const { list } = await import("@vercel/blob");
      const { blobs } = await list({ prefix: TOKEN_BLOB_PREFIX });
      if (blobs?.length) {
        blobs.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
        const r = await fetch(blobs[0].url, { cache: "no-store" });
        if (r.ok) {
          const j = await r.json();
          memToken = j.token || "";
          return memToken;
        }
      }
    } catch {}
  }
  return "";
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  try {
    if (req.method === "GET") {
      const token = await getStoredToken();
      if (!token) return res.status(200).json({ ok: true, connected: false });
      const data = await pullFromNotion(token);
      return res.status(200).json({ ok: true, connected: true, ...data });
    }
    if (req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      if (body.action === "connect") {
        const tok = String(body.token || "").trim();
        if (!tok) throw new Error("노션 API 시크릿 키(ntn_... 또는 secret_...)를 입력해 주세요.");
        const testData = await pullFromNotion(tok);
        memToken = tok;
        if (process.env.BLOB_READ_WRITE_TOKEN) {
          try {
            const { put, list, del } = await import("@vercel/blob");
            const { blobs: old } = await list({ prefix: TOKEN_BLOB_PREFIX });
            await put(`${TOKEN_BLOB_PREFIX}${Date.now()}.json`, JSON.stringify({ token: tok }), { access: "public", addRandomSuffix: false, contentType: "application/json" });
            if (old?.length) await del(old.map(b => b.url)).catch(() => {});
          } catch {}
        }
        return res.status(200).json({ ok: true, connected: true, ...testData });
      }
      const token = await getStoredToken();
      if (!token) return res.status(400).json({ ok: false, error: "노션 API가 아직 연결되지 않았습니다." });
      if (body.action === "toggle_task" && body.notionPageId) {
        await pushTaskToggleToNotion(token, body.notionPageId, Boolean(body.done));
        return res.status(200).json({ ok: true });
      }
      if (body.action === "create_task") {
        const pageId = await createTaskInNotion(token, body.task);
        return res.status(200).json({ ok: true, notionPageId: pageId });
      }
      if (body.action === "create_doc") {
        const pageId = await createDocInNotion(token, body.doc);
        return res.status(200).json({ ok: true, notionPageId: pageId });
      }
    }
    return res.status(400).json({ ok: false, error: "지원하지 않는 요청입니다." });
  } catch (err) {
    return res.status(200).json({ ok: false, connected: Boolean(memToken), error: String(err.message || err) });
  }
}
