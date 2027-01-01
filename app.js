(function () {
  const SEED = window.HUB_SEED;
  const LOCAL_KEY = "cozybeat_t1_hub_v3";
  let reviewsData = [];
  let notionSeed = { tasks: [], docs: [] };

  function getTodayKST() {
    try {
      const parts = new Intl.DateTimeFormat("sv-SE", {
        timeZone: "Asia/Seoul",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }).format(new Date());
      return parts; // YYYY-MM-DD
    } catch {
      const d = new Date();
      const pad = n => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    }
  }

  const todayStr = getTodayKST();
  const initYear = Number(todayStr.slice(0, 4)) || 2026;
  const initMonth = Number(todayStr.slice(5, 7)) || 12;

  const ui = {
    tab: "home",
    actor: localStorage.getItem("t1_actor") || "김은혜",
    unlocked: sessionStorage.getItem("t1_unlocked") === "1",
    calYear: (initYear === 2026 || initYear === 2027) ? initYear : 2026,
    calMonth: (initYear === 2026 || initYear === 2027) ? initMonth : 12,
    calMode: "calendar", // "calendar" | "list"
    calAssignee: "전체",
    docFilter: "전체",
    docQuery: "",
    showAbPreview: false,
    utmThumbId: "thumb_str1",
    utmVariant: "a",
    utmSource: "meta_ig",
    utmCampaign: "w4_ab_round1",
    assetFilter: "전체",
    abSubTab: "r1", // "overview" | "r1" | "r2" | "r3" | "r4" | "r5" | "thumbs" | "assets"
    pdWeek: "w4",
    ga4Scope: "auto", // "auto" | "customer" | "all"
    ga4Loading: false,
    ga4Data: null,
    ga4LastFetched: "",
    toolSubTab: "reviews", // "reviews" | "compliance" | "diag"
    revQuery: "",
    revTag: "전체",
    revPhotoOnly: false,
    complianceInput: "스마트워치처럼 가벼운 70g 코지비트! 어깨 통증 완화와 물리치료 효과를 사무실에서도 무소음으로 느껴보세요. 출산 직후 산후 손목 붓기 제거에도 추천합니다. 애플워치 디자인 마사지기.",
    storageMode: "connecting", // "vercel-blob" | "local-file" | "memory" | "offline"
    lastSavedInfo: "",
    lastPullMs: 0,
    notionConnected: false,
    notionSyncing: false,
    notionLastSync: "",
    notionError: "",
    slackConnected: false,
    slackSyncing: false,
    slackLastChecked: "",
    slackConfig: { channels: "C0CN816EPHQ", pdKeyword: "박정근,PD,피디", hours: 24, filterPdOnly: true },
    slackError: "",
    slackNotices: [],
    expandedNotices: {},
    viewsStats: null,
    sidebarClosed: localStorage.getItem("t1_sidebar_closed") === "1",
    navGroups: (() => { try { return JSON.parse(localStorage.getItem("t1_nav_groups_v1") || "{}"); } catch { return {}; } })(),
    collapsedSecs: (() => { try { return JSON.parse(localStorage.getItem("t1_collapsed_v1") || "{}"); } catch { return {}; } })()
  };

  let state = {
    notice: SEED.defaultNotice,
    resolvedNoticeMap: {},
    kpis: JSON.parse(JSON.stringify(SEED.kpis)),
    tasks: [],
    docs: [],
    abTests: JSON.parse(JSON.stringify(SEED.abTests)),
    assets20: JSON.parse(JSON.stringify(SEED.assets20)),
    diagnoses: JSON.parse(JSON.stringify(SEED.diagnoses)),
    pdMenus: JSON.parse(JSON.stringify(SEED.pdMenus || [])),
    lookerEmbedUrl: "",
    logs: [
      { time: "2026-12-30 13:15", actor: "시스템", msg: "1팀 통합 대시보드 v2 (클라우드 공용 저장 · 4주차 A/B · 1080×1440 썸네일) 초기화 완료" }
    ]
  };

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function isSecCollapsed(id) {
    return Boolean(ui.collapsedSecs && ui.collapsedSecs[id]);
  }

  function secCaret(id) {
    return isSecCollapsed(id) ? "▸" : "▾";
  }

  function saveCollapsedState() {
    try { localStorage.setItem("t1_collapsed_v1", JSON.stringify(ui.collapsedSecs || {})); } catch {}
  }

  function renderFoldAllBtn(secIds) {
    const allFolded = secIds.length > 0 && secIds.every(id => isSecCollapsed(id));
    return `<button class="n-btn" data-fold-all="${esc(secIds.join(","))}" data-fold-state="${allFolded ? "1" : "0"}" style="padding:4px 9px;font-size:12px;color:var(--n-muted);">${allFolded ? "모두 펼치기 ▾" : "메뉴 모두 접기 ▴"}</button>`;
  }

  function bindSectionCollapseEvents(root) {
    if (!root) return;
    root.querySelectorAll("[data-sec-toggle]").forEach(btn => {
      btn.onclick = e => {
        e.preventDefault();
        e.stopPropagation();
        const id = btn.dataset.secToggle;
        ui.collapsedSecs[id] = !ui.collapsedSecs[id];
        saveCollapsedState();
        render();
      };
    });
    root.querySelectorAll("[data-fold-all]").forEach(btn => {
      btn.onclick = () => {
        const ids = (btn.dataset.foldAll || "").split(",").filter(Boolean);
        const allFolded = btn.dataset.foldState === "1";
        ids.forEach(id => { ui.collapsedSecs[id] = !allFolded; });
        saveCollapsedState();
        root.querySelectorAll("details.n-toggle").forEach(d => { d.open = allFolded; });
        render();
      };
    });
  }

  function applySidebarUI() {
    const appEl = document.getElementById("notionApp");
    const openBtn = document.getElementById("sidebarOpenBtn");
    if (appEl) appEl.classList.toggle("sidebar-closed", Boolean(ui.sidebarClosed));
    if (openBtn) openBtn.style.display = ui.sidebarClosed ? "inline-flex" : "none";

    ["pages", "channels", "actors"].forEach(g => {
      const closed = Boolean(ui.navGroups && ui.navGroups[g]);
      const body = document.getElementById(`nav-group-${g}`);
      const caret = document.getElementById(`caret-${g}`);
      if (body) body.classList.toggle("collapsed", closed);
      if (caret) caret.textContent = closed ? "▸" : "▾";
    });
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function formatKstTime(iso) {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleString("ko-KR", {
        timeZone: "Asia/Seoul",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      return "";
    }
  }

  function updateSyncIndicator(storage, lastActor, updatedAt) {
    const dot = document.getElementById("syncDot");
    const txt = document.getElementById("syncStatusText");
    if (!dot || !txt) return;
    ui.storageMode = storage || ui.storageMode;
    const tStr = formatKstTime(updatedAt);
    const who = lastActor ? `${lastActor}${tStr ? " · " + tStr : ""}` : (tStr || "실시간 동기화");

    if (storage === "vercel-blob" || storage === "local-file") {
      dot.style.background = "#2B7A4B";
      txt.textContent = updatedAt ? `공용 저장됨 (${who})` : "공용 클라우드 연결됨";
    } else if (storage === "memory" || storage === "memory-fallback") {
      dot.style.background = "#CB7B2A";
      txt.textContent = "임시 저장 모드 (Blob 연결 확인)";
    } else {
      dot.style.background = "#9B9A97";
      txt.textContent = "브라우저 로컬 백업 모드";
    }
  }

  function addLog(msg) {
    const now = new Date();
    const pad = n => String(n).padStart(2, "0");
    const ts = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
    state.logs.unshift({ time: ts, actor: ui.actor, msg });
    if (state.logs.length > 60) state.logs.length = 60;
  }

  function mergeTasks(baseTasks, savedTasks) {
    const map = new Map();
    (baseTasks || []).forEach(t => map.set(t.id, { ...t }));
    (savedTasks || []).forEach(t => {
      if (!t || !t.id) return;
      if (t._deleted) {
        map.delete(t.id);
      } else if (map.has(t.id)) {
        map.set(t.id, { ...map.get(t.id), ...t });
      } else {
        map.set(t.id, { ...t });
      }
    });
    return Array.from(map.values()).sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
  }

  function mergeDocs(baseDocs, savedDocs) {
    const map = new Map();
    (baseDocs || []).forEach(d => map.set(d.id, { ...d }));
    (savedDocs || []).forEach(d => {
      if (!d || !d.id) return;
      if (d._deleted) {
        map.delete(d.id);
      } else if (map.has(d.id)) {
        map.set(d.id, { ...map.get(d.id), ...d });
      } else {
        map.set(d.id, { ...d });
      }
    });
    return Array.from(map.values()).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  }

  function applyIncomingState(incoming) {
    if (!incoming || typeof incoming !== "object") return;
    const baseTasks = notionSeed.tasks || [];
    const baseDocs = [...(SEED.officialDocs || []), ...(notionSeed.docs || [])];

    if (typeof incoming.notice === "string" && incoming.notice.trim()) {
      state.notice = incoming.notice;
    }
    if (incoming.resolvedNoticeMap && typeof incoming.resolvedNoticeMap === "object") {
      state.resolvedNoticeMap = incoming.resolvedNoticeMap;
    }
    if (Array.isArray(incoming.kpis) && incoming.kpis.length >= 6) {
      const kMap = new Map(incoming.kpis.map(k => [k.id, k]));
      state.kpis = SEED.kpis.map(sk => kMap.has(sk.id) ? { ...sk, current: kMap.get(sk.id).current, progress: Number(kMap.get(sk.id).progress ?? sk.progress) } : { ...sk });
    }
    if (Array.isArray(incoming.tasks)) {
      state.tasks = mergeTasks(baseTasks, incoming.tasks);
    }
    if (Array.isArray(incoming.docs)) {
      state.docs = mergeDocs(baseDocs, incoming.docs);
    }
    if (Array.isArray(incoming.abTests) && incoming.abTests.length > 0) {
      state.abTests = SEED.abTests.map((seedRow, idx) => {
        const saved = incoming.abTests.find(x => x.id === seedRow.id) || incoming.abTests[idx];
        return saved ? { ...seedRow, ...saved, id: seedRow.id, shortTab: seedRow.shortTab, campaignKey: seedRow.campaignKey, targets: seedRow.targets } : { ...seedRow };
      });
    }
    if (Array.isArray(incoming.assets20) && incoming.assets20.length > 0) {
      state.assets20 = incoming.assets20;
    }
    if (Array.isArray(incoming.diagnoses) && incoming.diagnoses.length > 0) {
      state.diagnoses = incoming.diagnoses;
    }
    if (Array.isArray(incoming.pdMenus) && incoming.pdMenus.length > 0) {
      state.pdMenus = incoming.pdMenus;
    }
    if (typeof incoming.lookerEmbedUrl === "string") {
      state.lookerEmbedUrl = incoming.lookerEmbedUrl;
    }
    if (Array.isArray(incoming.logs) && incoming.logs.length > 0) {
      state.logs = incoming.logs;
    }
  }

  async function loadRemoteState(showFeedback) {
    try {
      const r = await fetch("/api/state", { cache: "no-store" });
      if (r.ok) {
        const j = await r.json();
        ui.lastPullMs = Date.now();
        if (j.state) {
          applyIncomingState(j.state);
          try { localStorage.setItem(LOCAL_KEY, JSON.stringify(state)); } catch {}
        }
        updateSyncIndicator(j.storage, j.lastActor, j.updatedAt);
        render();
        if (showFeedback) {
          showToast(j.lastActor ? `🔄 최신 데이터 동기화 완료 (최근 수정: ${j.lastActor})` : "🔄 공용 저장소 최신 상태입니다");
        }
        return true;
      }
    } catch {}
    updateSyncIndicator("offline");
    if (showFeedback) showToast("⚠️ 서버 연결을 확인해 주세요 (로컬 백업 표시 중)");
    return false;
  }

  async function persistState(silent) {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(state)); } catch {}
    try {
      const r = await fetch("/api/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actor: ui.actor, state })
      });
      if (r.ok) {
        const j = await r.json();
        ui.lastPullMs = Date.now();
        updateSyncIndicator(j.storage, j.lastActor || ui.actor, j.updatedAt || new Date().toISOString());
        if (!silent) showToast(`✅ 공용 클라우드 저장 완료 (${ui.actor})`);
        return;
      }
    } catch {}
    updateSyncIndicator("offline");
    if (!silent) showToast("💾 브라우저에 임시 저장되었습니다");
  }

  // Modal helpers
  function openModal(html) {
    const box = document.getElementById("modalBox");
    const bd = document.getElementById("modalBackdrop");
    if (!box || !bd) return;
    box.innerHTML = html;
    bd.classList.add("open");
  }

  function closeModal() {
    const bd = document.getElementById("modalBackdrop");
    if (bd) bd.classList.remove("open");
  }

  document.getElementById("modalBackdrop").addEventListener("click", e => {
    if (e.target.id === "modalBackdrop") closeModal();
  });

  window.closeHubModal = closeModal;

  window.zoomImage = function (src, caption) {
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;gap:16px;margin-bottom:10px;">
        <strong>${esc(caption || "썸네일 원본 보기 (1080 × 1440px)")}</strong>
        <button class="n-btn" onclick="window.closeHubModal()">닫기 ✕</button>
      </div>
      <img src="${esc(src)}" alt="${esc(caption)}" style="max-width:86vw;max-height:78vh;display:block;margin:0 auto;border-radius:8px;border:1px solid var(--n-border);" />
    `);
  };

  window.copyText = function (txt, label) {
    navigator.clipboard.writeText(txt).then(() => {
      showToast(`📋 ${label || "복사 완료"}!`);
    }).catch(() => {
      const ta = document.createElement("textarea");
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      showToast(`📋 ${label || "복사 완료"}!`);
    });
  };

  function updateLockBtn() {
    const btn = document.getElementById("lockBtn");
    if (!btn) return;
    if (ui.unlocked) {
      btn.textContent = `🔓 편집 가능 (${ui.actor})`;
      btn.classList.add("unlocked");
    } else {
      btn.textContent = "🔒 읽기 전용 (잠금 해제)";
      btn.classList.remove("unlocked");
    }
  }

  function requireUnlock(onSuccess) {
    if (ui.unlocked) {
      if (onSuccess) onSuccess();
      return;
    }
    openModal(`
      <h3 style="margin:0 0 6px;">🔓 1팀 공용 편집 잠금 해제</h3>
      <p style="margin:0 0 14px;color:var(--n-muted);font-size:13px;">
        팀원 누구나 <strong>1팀 공용 비밀번호(4자리)</strong>를 입력하면 공지·KPI·일정·자료·A/B 기록·소재 체크리스트를 수정하고 전 팀원 화면에 공유할 수 있습니다.
      </p>
      <div style="margin-bottom:12px;">
        <label style="display:block;font-size:12px;color:var(--n-muted);margin-bottom:4px;">수정자 이름 선택</label>
        <select class="inp" id="pinActorSelect" style="max-width:200px;">
          ${SEED.members.map(m => `<option value="${esc(m.id)}" ${ui.actor === m.id ? "selected" : ""}>${esc(m.id)}</option>`).join("")}
        </select>
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        <input class="inp" id="pinInput" type="password" inputmode="numeric" placeholder="비밀번호 4자리" style="max-width:180px;" />
        <button class="n-btn n-btn-primary" id="pinConfirmBtn">잠금 해제</button>
        <button class="n-btn" id="pinCancelBtn">취소</button>
      </div>
    `);
    const inp = document.getElementById("pinInput");
    const sel = document.getElementById("pinActorSelect");
    inp.focus();
    const confirm = () => {
      if (inp.value.trim() === SEED.teamPin) {
        if (sel && sel.value) {
          ui.actor = sel.value;
          localStorage.setItem("t1_actor", ui.actor);
          renderActorGrid();
        }
        ui.unlocked = true;
        sessionStorage.setItem("t1_unlocked", "1");
        updateLockBtn();
        closeModal();
        render();
        showToast(`🔓 편집 모드가 켜졌습니다 (${ui.actor})`);
        if (onSuccess) onSuccess();
      } else {
        showToast("❌ 비밀번호가 일치하지 않습니다");
      }
    };
    document.getElementById("pinConfirmBtn").onclick = confirm;
    document.getElementById("pinCancelBtn").onclick = closeModal;
    inp.onkeydown = e => { if (e.key === "Enter") confirm(); };
  }

  // Slack PD Notice Sync & Resolve
  function updateSlackBtn() {
    const btn = document.getElementById("slackSyncBtn");
    if (!btn) return;
    if (ui.slackSyncing) {
      btn.textContent = "🔄 슬랙 확인 중...";
    } else if (ui.slackConnected || ui.slackLastChecked) {
      btn.textContent = "🟢 슬랙 동기화됨";
      btn.style.borderColor = "#B7D9C4";
      btn.style.background = "#EDF3EC";
      btn.style.color = "#2B7A4B";
    } else {
      btn.textContent = "💬 슬랙 연동";
      btn.style.borderColor = "";
      btn.style.background = "";
      btn.style.color = "";
    }
  }

  async function syncWithSlack(silent) {
    ui.slackSyncing = true;
    updateSlackBtn();
    try {
      const r = await fetch("/api/slack", { cache: "no-store" });
      const j = await r.json();
      ui.slackSyncing = false;
      if (j.ok) {
        ui.slackConnected = Boolean(j.connected);
        ui.slackLastChecked = j.lastCheckedAt || "";
        ui.slackError = j.apiError || "";
        ui.slackConfig = {
          channels: j.channels || "C0CN816EPHQ",
          pdKeyword: j.pdKeyword ?? "박정근,PD,피디",
          hours: j.hours || 24,
          filterPdOnly: j.filterPdOnly !== false
        };
        ui.slackNotices = Array.isArray(j.notices) ? j.notices : [];
        updateSlackBtn();
        if (ui.tab === "home") render();
        if (!silent) showToast(`💬 슬랙 공지 동기화 완료 (${ui.slackNotices.filter(n => !n.resolved).length}건 미해결)`);
        return true;
      }
    } catch (e) {
      ui.slackSyncing = false;
      ui.slackError = String(e.message || e);
    }
    updateSlackBtn();
    return false;
  }

  function openSlackConnectModal() {
    const webhookUrl = `${window.location.origin}/api/slack`;
    openModal(`
      <div style="width:min(560px, 88vw);">
        <h3 style="margin:0 0 6px;">💬 슬랙 PD님 공지 자동 수신 연동</h3>
        <p style="margin:0 0 12px;font-size:12.8px;color:var(--n-muted);">
          최근 하루(24시간) 동안 올라온 <strong>박정근 PD님 슬랙 공지 원문</strong>을 홈 최상단 공지함에 자동으로 띄우고, 처리 후 <strong>[✓ 해결]</strong> 버튼으로 지울 수 있습니다.
        </p>

        <div class="n-callout ${ui.slackConnected ? "green" : "yellow"}" style="margin-bottom:12px;">
          <span class="n-callout-ico">${ui.slackConnected ? "🟢" : "💬"}</span>
          <div>
            <strong>현재 상태: ${ui.slackConnected ? "슬랙 API 실시간 자동 조회 활성" : "슬랙 토큰 미연결 (웹훅 수신 및 수동 공지 등록 가능)"}</strong>
            ${ui.slackError ? `<div style="color:var(--n-coral);font-size:12px;margin-top:3px;">오류: ${esc(ui.slackError)}</div>` : ""}
          </div>
        </div>

        <div style="border:1px solid var(--n-border);border-radius:7px;padding:12px;margin-bottom:12px;">
          <strong style="display:block;margin-bottom:6px;font-size:13.3px;">방법 1. 슬랙 API 토큰 직접 연결 (최근 N시간 자동 조회)</strong>
          <div style="font-size:11.8px;color:var(--n-muted);margin-bottom:8px;">
            슬랙 앱(<code>channels:history</code>, <code>users:read</code> 권한)의 토큰(<code>xoxb-...</code> 또는 <code>xoxp-...</code>)을 1회 입력하면 지정 채널에서 PD님 공지 원문을 자동으로 읽어옵니다.
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            <input class="inp" id="slkTokenInp" type="password" placeholder="xoxb-... 또는 xoxp-... 토큰 입력 (기존 토큰 유지 시 비워두기)" />
            <div style="display:grid;grid-template-columns:1fr 1fr 90px;gap:8px;">
              <div>
                <label style="font-size:11.5px;color:var(--n-muted);display:block;">채널 ID (쉼표 구분)</label>
                <input class="inp" id="slkChannelsInp" value="${esc(ui.slackConfig.channels)}" placeholder="C0CN816EPHQ" />
              </div>
              <div>
                <label style="font-size:11.5px;color:var(--n-muted);display:block;">작성자 필터 키워드</label>
                <input class="inp" id="slkPdKwInp" value="${esc(ui.slackConfig.pdKeyword)}" placeholder="박정근,PD" />
              </div>
              <div>
                <label style="font-size:11.5px;color:var(--n-muted);display:block;">조회 범위(시간)</label>
                <input class="inp" id="slkHoursInp" type="number" min="1" max="168" value="${Number(ui.slackConfig.hours) || 24}" />
              </div>
            </div>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.3px;cursor:pointer;">
              <input type="checkbox" id="slkFilterPdChk" ${ui.slackConfig.filterPdOnly ? "checked" : ""} /> PD님 작성 메시지만 필터링해서 가져오기
            </label>
            <div style="display:flex;gap:8px;">
              <button class="n-btn n-btn-primary" id="slkConnectBtn">연결 저장 · 지금 불러오기</button>
              <button class="n-btn" id="slkPullNowBtn">🔄 새로 불러오기</button>
            </div>
          </div>
        </div>

        <div style="border:1px solid var(--n-border);border-radius:7px;padding:12px;background:var(--n-sidebar);margin-bottom:12px;">
          <strong style="display:block;margin-bottom:4px;font-size:13.3px;">방법 2. 슬랙 관리자 승인 없이 Zapier / 웹훅으로 자동 전송</strong>
          <div style="font-size:11.8px;color:var(--n-muted);margin-bottom:6px;">
            필메프 슬랙에서 앱 설치가 막혀 있다면, Zapier에서 <em>"Slack 새 메시지 → Webhooks POST"</em>로 아래 주소에 보내면 원문이 즉시 자동 도착합니다.
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            <input class="inp" readonly value="${esc(webhookUrl)}" style="font-family:monospace;font-size:11.8px;" />
            <button class="n-btn" onclick="window.copyText('${esc(webhookUrl)}', '슬랙 수신 웹훅 URL 복사')">URL 복사</button>
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;">
          <button class="n-btn" onclick="window.closeHubModal()">닫기</button>
        </div>
      </div>
    `);

    document.getElementById("slkConnectBtn").onclick = async () => {
      const btn = document.getElementById("slkConnectBtn");
      btn.textContent = "연결 확인 중...";
      btn.disabled = true;
      try {
        const r = await fetch("/api/slack", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "connect",
            token: document.getElementById("slkTokenInp").value.trim(),
            channels: document.getElementById("slkChannelsInp").value.trim(),
            pdKeyword: document.getElementById("slkPdKwInp").value.trim(),
            hours: Number(document.getElementById("slkHoursInp").value) || 24,
            filterPdOnly: document.getElementById("slkFilterPdChk").checked
          })
        });
        const j = await r.json();
        if (j.ok && j.connected) {
          closeModal();
          await syncWithSlack(false);
          showToast(`🟢 슬랙 연동 성공! 최근 공지 ${j.pulledCount || 0}건을 불러왔습니다.`);
        } else {
          btn.textContent = "연결 저장 · 지금 불러오기";
          btn.disabled = false;
          showToast("❌ 슬랙 연결 실패: " + (j.error || "토큰과 채널 초대를 확인해 주세요"));
        }
      } catch {
        btn.textContent = "연결 저장 · 지금 불러오기";
        btn.disabled = false;
        showToast("❌ 네트워크 오류");
      }
    };

    document.getElementById("slkPullNowBtn").onclick = async () => {
      closeModal();
      await syncWithSlack(false);
    };
  }

  function openAddNoticeModal() {
    requireUnlock(() => {
      openModal(`
        <div style="width:min(540px, 86vw);">
          <h3 style="margin:0 0 8px;">➕ PD님 슬랙 공지 원문 / 팀 핵심 공지 추가</h3>
          <p style="margin:0 0 10px;font-size:12.3px;color:var(--n-muted);">등록된 공지는 홈 최상단에 원문 그대로 표시되며, 처리가 끝나면 <strong>[✓ 해결]</strong> 버튼을 눌러 깔끔하게 지울 수 있습니다.</p>
          <div style="display:flex;flex-direction:column;gap:9px;">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <div>
                <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">구분 / 작성자</label>
                <select class="inp" id="ntcAuthorSel">
                  <option value="박정근 PD">🚨 박정근 PD님 슬랙 공지</option>
                  <option value="1팀 핵심 공지">📌 1팀 핵심 공지 (${esc(ui.actor)})</option>
                </select>
              </div>
              <div>
                <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">슬랙 원본 링크 (선택)</label>
                <input class="inp" id="ntcLinkInp" placeholder="https://5-hba1856.slack.com/..." />
              </div>
            </div>
            <div>
              <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">개조식 핵심 요약 (비워두면 원문에서 자동 생성)</label>
              <textarea class="inp" id="ntcSummaryInp" rows="2" placeholder="• 핵심 요약 1줄~2줄 (평소에는 이 요약만 깔끔하게 보이고 [원문 보기] 클릭 시 아래 원문이 펼쳐집니다)"></textarea>
            </div>
            <div>
              <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">공지 원문 전체 *</label>
              <textarea class="inp" id="ntcTextInp" rows="5" placeholder="슬랙에 올라온 PD님 공지 원문이나 팀원 필독 사항을 그대로 붙여넣으세요..."></textarea>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;">
            <button class="n-btn" onclick="window.closeHubModal()">취소</button>
            <button class="n-btn n-btn-primary" id="ntcSaveBtn">공지 등록</button>
          </div>
        </div>
      `);
      document.getElementById("ntcSaveBtn").onclick = async () => {
        const text = document.getElementById("ntcTextInp").value.trim();
        if (!text) { showToast("공지 원문을 입력해 주세요"); return; }
        const summary = document.getElementById("ntcSummaryInp").value.trim();
        const author = document.getElementById("ntcAuthorSel").value;
        const permalink = document.getElementById("ntcLinkInp").value.trim();
        await fetch("/api/slack", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "add_notice",
            source: author.includes("PD") ? "pd-manual" : "team-manual",
            author,
            channelName: author.includes("PD") ? "#슬랙 공지" : "1팀 공지",
            summary,
            text,
            permalink
          })
        });
        addLog(`새 공지 등록 (${author}): ${text.slice(0, 28)}`);
        closeModal();
        await syncWithSlack(true);
        await persistState(true);
        showToast("📌 상단 핵심 공지에 등록되었습니다");
      };
    });
  }

  // Notion 2-way Sync
  function updateNotionBtn() {
    const btn = document.getElementById("notionSyncBtn");
    if (!btn) return;
    if (ui.notionSyncing) {
      btn.textContent = "🔄 노션 동기화 중...";
    } else if (ui.notionConnected) {
      btn.textContent = "🟢 노션 연동됨";
      btn.style.borderColor = "#B7D9C4";
      btn.style.background = "#EDF3EC";
      btn.style.color = "#2B7A4B";
    } else {
      btn.textContent = "🔗 노션 연동";
      btn.style.borderColor = "";
      btn.style.background = "";
      btn.style.color = "";
    }
  }

  async function syncWithNotion(silent) {
    ui.notionSyncing = true;
    updateNotionBtn();
    try {
      const r = await fetch("/api/notion", { cache: "no-store" });
      const j = await r.json();
      ui.notionSyncing = false;
      if (j.ok && j.connected) {
        ui.notionConnected = true;
        ui.notionError = "";
        ui.notionLastSync = new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" });
        if (Array.isArray(j.tasks) && j.tasks.length) {
          state.tasks = mergeTasks(j.tasks, state.tasks.filter(t => String(t.id).startsWith("custom_")));
        }
        if (Array.isArray(j.docs) && j.docs.length) {
          state.docs = mergeDocs([...(SEED.officialDocs || []), ...j.docs], state.docs.filter(d => String(d.id).startsWith("cdoc_")));
        }
        updateNotionBtn();
        render();
        if (!silent) showToast(`🟢 노션 실시간 동기화 완료 (${j.tasks?.length || 0}개 일정)`);
        return true;
      }
      ui.notionConnected = Boolean(j.connected);
      ui.notionError = j.error || "";
    } catch (err) {
      ui.notionSyncing = false;
      ui.notionError = String(err.message || err);
    }
    updateNotionBtn();
    return false;
  }

  async function pushNotionAction(payload) {
    if (!ui.notionConnected) return null;
    try {
      const r = await fetch("/api/notion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      return await r.json();
    } catch {
      return null;
    }
  }

  function openNotionConnectModal() {
    openModal(`
      <div style="max-width:520px;">
        <h3 style="margin:0 0 6px;">🔗 노션 API 실시간 양방향 연동</h3>
        <p style="margin:0 0 12px;font-size:13px;color:var(--n-muted);">
          현재 대시보드에는 <strong>12/30 기준 팀 노션 일정(${state.tasks.length}건) 및 자료(${state.docs.length}건)</strong>가 기본 내장되어 있으며, 대시보드 내 수정 사항은 <strong>공용 클라우드 저장소</strong>를 통해 모든 팀원에게 즉시 공유됩니다.<br/>
          노션 원본 DB와도 실시간 자동 반영하려면 노션 통합 시크릿 토큰을 연결해 주세요.
        </p>
        <div class="n-callout ${ui.notionConnected ? "green" : "yellow"}" style="margin-bottom:12px;">
          <span class="n-callout-ico">${ui.notionConnected ? "🟢" : "🔑"}</span>
          <div>
            <strong>상태: ${ui.notionConnected ? `노션 API 실시간 양방향 연결됨 (최근 동기화 ${ui.notionLastSync || "완료"})` : "노션 API 시크릿 키 최초 1회 입력 대기 중"}</strong>
            <div style="font-size:12px;color:var(--n-muted);margin-top:3px;">
              ${ui.notionConnected
                ? "노션과 대시보드가 실시간 양방향으로 연결되어 있습니다 (일정 체크·일정 추가·자료 추가 시 노션에도 자동 반영)."
                : "아래 3단계(1분)로 시크릿 키를 한 번만 등록하면 클라우드에 저장되어 4명 팀원 모두 노션과 실시간 자동 동기화됩니다."}
            </div>
            ${ui.notionError ? `<div style="color:var(--n-coral);font-size:12px;margin-top:3px;">${esc(ui.notionError)}</div>` : ""}
          </div>
        </div>
        ${!ui.notionConnected ? `
          <div style="font-size:12.2px;background:var(--n-sidebar);border:1px solid var(--n-border);border-radius:7px;padding:10px 12px;margin-bottom:12px;line-height:1.6;">
            <strong>📌 최초 1회 1분 연결 방법</strong><br/>
            1️⃣ <a href="https://www.notion.so/profile/integrations" target="_blank" rel="noopener" style="color:var(--n-blue);font-weight:600;">노션 API 통합 페이지 ↗</a>에서 <strong>새 API 통합</strong> 생성 → <code>ntn_...</code> 시크릿 복사<br/>
            2️⃣ <a href="https://www.notion.so/434df026f1f981f38c8cd54b589144ed" target="_blank" rel="noopener" style="color:var(--n-blue);font-weight:600;">1팀 노션 메인 페이지 ↗</a> 우측 상단 <strong>••• → 연결(Connections)</strong>에서 방금 만든 통합 추가<br/>
            3️⃣ 아래 칸에 <code>ntn_...</code> 시크릿 붙여넣고 <strong>[연결 · 동기화]</strong> 클릭!
          </div>
        ` : ""}
        <div style="display:flex;gap:8px;margin-bottom:12px;">
          <input class="inp" id="notionTokenInp" type="password" placeholder="ntn_... 또는 secret_... 입력" />
          <button class="n-btn n-btn-primary" id="notionConnectConfirm">연결 · 동기화</button>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <button class="n-btn" id="notionPullNowBtn" ${ui.notionConnected ? "" : "disabled"}>🔄 지금 노션에서 다시 불러오기</button>
          <button class="n-btn" onclick="window.closeHubModal()">닫기</button>
        </div>
      </div>
    `);
    document.getElementById("notionConnectConfirm").onclick = async () => {
      const tok = document.getElementById("notionTokenInp").value.trim();
      if (!tok) { showToast("토큰을 입력해 주세요"); return; }
      const btn = document.getElementById("notionConnectConfirm");
      btn.textContent = "연결 중...";
      btn.disabled = true;
      try {
        const r = await fetch("/api/notion", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "connect", token: tok })
        });
        const j = await r.json();
        if (j.ok && j.connected) {
          ui.notionConnected = true;
          ui.notionLastSync = new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" });
          if (Array.isArray(j.tasks)) state.tasks = mergeTasks(j.tasks, state.tasks.filter(t => String(t.id).startsWith("custom_")));
          if (Array.isArray(j.docs)) state.docs = mergeDocs([...(SEED.officialDocs || []), ...j.docs], state.docs.filter(d => String(d.id).startsWith("cdoc_")));
          updateNotionBtn();
          closeModal();
          await persistState(true);
          render();
          showToast("🟢 노션 양방향 연동이 완료되었습니다!");
        } else {
          btn.textContent = "연결 · 동기화";
          btn.disabled = false;
          showToast("❌ 연결 실패: " + (j.error || "권한을 확인해 주세요"));
        }
      } catch {
        btn.textContent = "연결 · 동기화";
        btn.disabled = false;
        showToast("❌ 네트워크 오류");
      }
    };
    const pullBtn = document.getElementById("notionPullNowBtn");
    if (pullBtn) {
      pullBtn.onclick = async () => {
        closeModal();
        await syncWithNotion(false);
      };
    }
  }

  // Sidebar & Navigation
  function renderActorGrid() {
    const grid = document.getElementById("actorGrid");
    if (!grid) return;
    grid.innerHTML = SEED.members.map(m => `
      <button class="n-actor-btn ${ui.actor === m.id ? "active" : ""}" data-actor="${esc(m.id)}">${esc(m.id)}</button>
    `).join("");
    grid.querySelectorAll("[data-actor]").forEach(btn => {
      btn.onclick = () => {
        ui.actor = btn.dataset.actor;
        localStorage.setItem("t1_actor", ui.actor);
        renderActorGrid();
        updateLockBtn();
        pingViewActor(ui.actor);
        showToast(`👤 작성자가 '${ui.actor}'님으로 선택되었습니다`);
      };
    });
  }

  function updateNavUI() {
    document.querySelectorAll(".n-nav-item[data-tab]").forEach(b => {
      b.classList.toggle("active", b.dataset.tab === ui.tab);
    });
    const labels = {
      home: "⚡ 코지비트 1팀 / 🏠 대시보드 홈",
      pd: "⚡ 코지비트 1팀 / 📋 주차별 PD님 메뉴판",
      ab: "⚡ 코지비트 1팀 / 🧪 A/B 테스트 · 소재 20건",
      tools: "⚡ 코지비트 1팀 / 💬 리뷰 261건 · 심의 검수",
      editor: "⚡ 코지비트 1팀 / ✏️ 중계페이지 공동 에디터 (A안 · B안)"
    };
    const bc = document.getElementById("breadcrumb");
    if (bc) bc.textContent = labels[ui.tab] || labels.home;
  }

  // =========================================================================
  // TAB 1: HOME (공지 + 누적 KPI + 공동 일정 달력 + 자료 아카이브)
  // =========================================================================
  function openEditNoticeModal() {
    requireUnlock(() => {
      openModal(`
        <div style="width:min(580px, 86vw);">
          <h3 style="margin:0 0 8px;">📌 이번 주 1팀 핵심 공지 수정</h3>
          <p style="margin:0 0 10px;font-size:12.5px;color:var(--n-muted);">줄바꿈으로 항목을 구분해 작성하면 홈 최상단 공지 박스에 전 팀원 공통으로 표시됩니다.</p>
          <textarea class="inp" id="noticeTextarea" rows="6" style="line-height:1.6;">${esc(state.notice)}</textarea>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;">
            <button class="n-btn" onclick="window.closeHubModal()">취소</button>
            <button class="n-btn n-btn-primary" id="saveNoticeBtn">저장 및 공유</button>
          </div>
        </div>
      `);
      document.getElementById("saveNoticeBtn").onclick = async () => {
        const val = document.getElementById("noticeTextarea").value.trim();
        if (!val) { showToast("공지 내용을 입력해 주세요"); return; }
        state.notice = val;
        addLog("상단 팀 핵심 공지 업데이트");
        closeModal();
        render();
        await persistState(false);
      };
    });
  }

  function openTaskModal(taskId, defaultDate) {
    const existing = taskId ? state.tasks.find(t => t.id === taskId) : null;
    if (!existing && !ui.unlocked) {
      requireUnlock(() => openTaskModal(null, defaultDate));
      return;
    }
    const isEdit = Boolean(existing);
    const t = existing || {
      id: "custom_" + Date.now(),
      title: "",
      date: defaultDate || todayStr,
      category: "일정",
      assignees: [ui.actor],
      done: false,
      note: "",
      link: ""
    };
    const canDelete = isEdit && !t.notionPageId;

    openModal(`
      <div style="width:min(520px, 86vw);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <h3 style="margin:0;">${isEdit ? "📅 일정 · 할 일 상세 / 수정" : "➕ 새 일정 · 할 일 추가"}</h3>
          <button class="n-btn" onclick="window.closeHubModal()">✕</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <div>
            <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">제목 *</label>
            <input class="inp" id="tmTitle" value="${esc(t.title)}" placeholder="예: 1차 A/B 테스트 48시간 GA4 중간 점검" />
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">날짜</label>
              <input class="inp" id="tmDate" type="date" value="${esc(t.date || todayStr)}" />
            </div>
            <div>
              <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">구분</label>
              <select class="inp" id="tmCat">
                ${["일정", "마감", "할 일", "회의", "발표"].map(c => `<option value="${c}" ${t.category === c ? "selected" : ""}>${c}</option>`).join("")}
              </select>
            </div>
          </div>
          <div>
            <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:4px;">담당자 (복수 선택 가능)</label>
            <div style="display:flex;gap:8px;flex-wrap:wrap;" id="tmAssignees">
              ${["1팀 전체", ...SEED.members.map(m => m.id)].map(name => {
                const checked = (t.assignees || []).includes(name);
                return `<label style="display:inline-flex;align-items:center;gap:4px;font-size:12.5px;padding:3px 8px;border:1px solid var(--n-border);border-radius:5px;cursor:pointer;">
                  <input type="checkbox" value="${esc(name)}" ${checked ? "checked" : ""} /> ${esc(name)}
                </label>`;
              }).join("")}
            </div>
          </div>
          <div>
            <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">메모 / 회의 요약</label>
            <textarea class="inp" id="tmNote" rows="3" placeholder="장소, 핵심 안건, 참고 메모">${esc(t.note || "")}</textarea>
          </div>
          <div>
            <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">관련 링크 (선택)</label>
            <input class="inp" id="tmLink" value="${esc(t.link || "")}" placeholder="https://..." />
          </div>
          <label style="display:inline-flex;align-items:center;gap:6px;font-weight:600;cursor:pointer;">
            <input type="checkbox" id="tmDone" ${t.done ? "checked" : ""} /> 완료 처리됨 (체크 시 취소선 표시)
          </label>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;gap:8px;flex-wrap:wrap;">
          <div style="display:flex;gap:6px;">
            ${t.link ? `<a class="n-btn" href="${esc(t.link)}" target="_blank" rel="noopener">🔗 관련 링크 열기 ↗</a>` : ""}
            ${t.notionUrl ? `<a class="n-btn" href="${esc(t.notionUrl)}" target="_blank" rel="noopener">📝 노션 원본 ↗</a>` : ""}
            ${canDelete ? `<button class="n-btn" id="tmDeleteBtn" style="color:var(--n-coral);">🗑️ 삭제</button>` : ""}
          </div>
          <div style="display:flex;gap:8px;">
            <button class="n-btn" onclick="window.closeHubModal()">닫기</button>
            <button class="n-btn n-btn-primary" id="tmSaveBtn">${isEdit ? "수정 저장" : "일정 등록"}</button>
          </div>
        </div>
      </div>
    `);

    document.getElementById("tmSaveBtn").onclick = () => {
      requireUnlock(async () => {
        const title = document.getElementById("tmTitle").value.trim();
        if (!title) { showToast("제목을 입력해 주세요"); return; }
        const date = document.getElementById("tmDate").value;
        const category = document.getElementById("tmCat").value;
        const assignees = Array.from(document.querySelectorAll("#tmAssignees input:checked")).map(el => el.value);
        const note = document.getElementById("tmNote").value.trim();
        const link = document.getElementById("tmLink").value.trim();
        const done = document.getElementById("tmDone").checked;

        const updated = {
          ...t,
          title,
          date,
          category,
          assignees: assignees.length ? assignees : ["1팀 전체"],
          note,
          link,
          done,
          status: done ? "완료" : "할 일"
        };

        if (isEdit) {
          const idx = state.tasks.findIndex(x => x.id === t.id);
          if (idx >= 0) state.tasks[idx] = updated;
          if (t.notionPageId && t.done !== done) {
            pushNotionAction({ action: "toggle_task", notionPageId: t.notionPageId, done });
          }
          addLog(`일정 수정: ${title}`);
        } else {
          state.tasks.push(updated);
          state.tasks.sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
          const res = await pushNotionAction({ action: "create_task", task: updated });
          if (res?.ok && res.notionPageId) updated.notionPageId = res.notionPageId;
          addLog(`새 일정 추가: ${title} (${date})`);
        }
        closeModal();
        render();
        await persistState(false);
      });
    };

    const delBtn = document.getElementById("tmDeleteBtn");
    if (delBtn) {
      delBtn.onclick = () => {
        requireUnlock(async () => {
          state.tasks = state.tasks.filter(x => x.id !== t.id);
          addLog(`일정 삭제: ${t.title}`);
          closeModal();
          render();
          await persistState(false);
        });
      };
    }
  }

  function openAddDocModal(docId) {
    const existing = docId ? state.docs.find(d => d.id === docId) : null;
    requireUnlock(() => {
      const isEdit = Boolean(existing);
      const d = existing || {
        id: "cdoc_" + Date.now(),
        title: "",
        authors: [ui.actor],
        week: "4주차",
        category: "팀 자료",
        summary: "",
        date: todayStr,
        link: ""
      };
      const canDelete = isEdit && String(d.id).startsWith("cdoc_");

      openModal(`
        <div style="width:min(520px, 86vw);">
          <h3 style="margin:0 0 10px;">${isEdit ? "🗂️ 자료 수정" : "➕ 새 자료 · 회의록 등록"}</h3>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div>
              <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">자료 제목 *</label>
              <input class="inp" id="dmTitle" value="${esc(d.title)}" placeholder="예: [4주차] 1차 A/B 테스트 72시간 GA4 중간 리포트" />
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
              <div>
                <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">작성/공유자</label>
                <select class="inp" id="dmAuthor">
                  ${["김은혜", "신정민", "이정훈", "김소영", "1팀 전체", "PD님 공유 기준 자료"].map(a => `<option value="${a}" ${(d.authors || [])[0] === a ? "selected" : ""}>${a}</option>`).join("")}
                </select>
              </div>
              <div>
                <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">주차</label>
                <select class="inp" id="dmWeek">
                  ${["1주차", "2주차", "3주차", "4주차", "5주차", "6주차", "7주차", "8주차"].map(w => `<option value="${w}" ${d.week === w ? "selected" : ""}>${w}</option>`).join("")}
                </select>
              </div>
              <div>
                <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">분류</label>
                <select class="inp" id="dmCat">
                  ${["팀 자료", "회의록", "A/B 배포", "PD님 공유 기준", "리뷰·설문", "시안·기획"].map(c => `<option value="${c}" ${d.category === c ? "selected" : ""}>${c}</option>`).join("")}
                </select>
              </div>
            </div>
            <div>
              <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">링크 URL *</label>
              <input class="inp" id="dmLink" value="${esc(d.link || "")}" placeholder="https://docs.google.com/... 또는 피그마·노션 링크" />
            </div>
            <div>
              <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">한 줄 요약</label>
              <input class="inp" id="dmSummary" value="${esc(d.summary || "")}" placeholder="핵심 내용 한 줄 요약" />
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;margin-top:16px;">
            <div>
              ${canDelete ? `<button class="n-btn" id="dmDelBtn" style="color:var(--n-coral);">🗑️ 삭제</button>` : ""}
            </div>
            <div style="display:flex;gap:8px;">
              <button class="n-btn" onclick="window.closeHubModal()">취소</button>
              <button class="n-btn n-btn-primary" id="dmSaveBtn">${isEdit ? "수정 저장" : "자료 등록"}</button>
            </div>
          </div>
        </div>
      `);

      document.getElementById("dmSaveBtn").onclick = async () => {
        const title = document.getElementById("dmTitle").value.trim();
        const link = document.getElementById("dmLink").value.trim();
        if (!title) { showToast("자료 제목을 입력해 주세요"); return; }
        const updated = {
          ...d,
          title,
          authors: [document.getElementById("dmAuthor").value],
          week: document.getElementById("dmWeek").value,
          category: document.getElementById("dmCat").value,
          link: link || SEED.notionUrl,
          summary: document.getElementById("dmSummary").value.trim(),
          date: d.date || todayStr
        };
        if (isEdit) {
          const idx = state.docs.findIndex(x => x.id === d.id);
          if (idx >= 0) state.docs[idx] = updated;
          addLog(`자료 수정: ${title}`);
        } else {
          state.docs.unshift(updated);
          await pushNotionAction({ action: "create_doc", doc: updated });
          addLog(`새 자료 등록: ${title}`);
        }
        closeModal();
        render();
        await persistState(false);
      };

      const delBtn = document.getElementById("dmDelBtn");
      if (delBtn) {
        delBtn.onclick = async () => {
          state.docs = state.docs.filter(x => x.id !== d.id);
          addLog(`자료 삭제: ${d.title}`);
          closeModal();
          render();
          await persistState(false);
        };
      }
    });
  }

  function renderCalendarCells() {
    const year = ui.calYear;
    const month = ui.calMonth; // 1..12
    const firstDay = new Date(year, month - 1, 1);
    const startDow = firstDay.getDay(); // 0=Sun
    const daysInMonth = new Date(year, month, 0).getDate();
    const prevMonthDays = new Date(year, month - 1, 0).getDate();

    const filteredTasks = state.tasks.filter(t => {
      if (ui.calAssignee === "전체") return true;
      const arr = t.assignees || [];
      return arr.includes(ui.calAssignee) || arr.includes("1팀 전체");
    });

    const byDate = {};
    filteredTasks.forEach(t => {
      if (!t.date) return;
      if (!byDate[t.date]) byDate[t.date] = [];
      byDate[t.date].push(t);
    });

    const totalCells = Math.ceil((startDow + daysInMonth) / 7) * 7;
    const pad = n => String(n).padStart(2, "0");
    let cellsHtml = ["일", "월", "화", "수", "목", "금", "토"].map(d => `<div class="cal-dow">${d}</div>`).join("");

    for (let i = 0; i < totalCells; i++) {
      const offset = i - startDow + 1;
      let cellYear = year, cellMonth = month, dayNum = offset, other = false;
      if (offset < 1) {
        other = true;
        dayNum = prevMonthDays + offset;
        cellMonth = month - 1;
        if (cellMonth < 1) { cellMonth = 12; cellYear--; }
      } else if (offset > daysInMonth) {
        other = true;
        dayNum = offset - daysInMonth;
        cellMonth = month + 1;
        if (cellMonth > 12) { cellMonth = 1; cellYear++; }
      }
      const dateStr = `${cellYear}-${pad(cellMonth)}-${pad(dayNum)}`;
      const isToday = dateStr === todayStr;
      const evs = byDate[dateStr] || [];

      cellsHtml += `
        <div class="cal-cell ${other ? "other-month" : ""} ${isToday ? "today" : ""}" data-cell-date="${dateStr}">
          <div class="cal-day-num">
            <span>${dayNum}${isToday ? " · 오늘" : ""}</span>
            ${!other ? `<button class="n-btn" data-quick-add="${dateStr}" style="padding:0 5px;font-size:11px;border:0;color:var(--n-muted);" title="이 날짜에 일정 추가">+</button>` : ""}
          </div>
          ${evs.map(ev => {
            const isDeadline = /마감|발표|제출/.test(ev.category || "") || /마감|발표/.test(ev.title || "");
            return `<div class="cal-ev ${isDeadline ? "deadline" : ""} ${ev.done ? "done" : ""}" data-task-id="${esc(ev.id)}" title="${esc(ev.title)} (${esc((ev.assignees || []).join(", "))})">
              ${ev.done ? "✓ " : ""}${esc(ev.title)}
            </div>`;
          }).join("")}
        </div>
      `;
    }
    return `<div class="cal-grid">${cellsHtml}</div>`;
  }

  function renderCalendarList() {
    const pad = n => String(n).padStart(2, "0");
    const prefix = `${ui.calYear}-${pad(ui.calMonth)}`;
    const list = state.tasks.filter(t => {
      const matchMonth = (t.date || "").startsWith(prefix);
      const matchAssignee = ui.calAssignee === "전체" || (t.assignees || []).includes(ui.calAssignee) || (t.assignees || []).includes("1팀 전체");
      return matchMonth && matchAssignee;
    });

    if (!list.length) {
      return `<div class="n-card" style="text-align:center;color:var(--n-muted);padding:24px;">해당 월·담당자의 일정이 없습니다.</div>`;
    }

    return `
      <div class="n-table-wrap">
        <table class="n-table">
          <thead>
            <tr>
              <th style="width:52px;text-align:center;">완료</th>
              <th style="width:105px;">날짜</th>
              <th style="width:76px;">구분</th>
              <th>일정 · 할 일</th>
              <th style="width:130px;">담당</th>
              <th>메모</th>
            </tr>
          </thead>
          <tbody>
            ${list.map(t => `
              <tr>
                <td style="text-align:center;">
                  <input type="checkbox" data-toggle-task="${esc(t.id)}" ${t.done ? "checked" : ""} />
                </td>
                <td style="white-space:nowrap;font-weight:${t.date === todayStr ? "700" : "400"};color:${t.date === todayStr ? "var(--n-coral)" : "inherit"};">${esc(t.date || "-")}</td>
                <td><span class="n-tag ${/마감|발표/.test(t.category || "") ? "red" : "blue"}">${esc(t.category || "일정")}</span></td>
                <td>
                  <a href="#" data-task-id="${esc(t.id)}" style="text-decoration:${t.done ? "line-through" : "none"};font-weight:600;color:${t.done ? "var(--n-muted)" : "var(--n-text)"};">${esc(t.title)}</a>
                </td>
                <td>${(t.assignees || []).map(a => `<span class="n-tag">${esc(a)}</span>`).join(" ")}</td>
                <td style="color:var(--n-muted);font-size:12px;">
                  ${esc((t.note || "").slice(0, 65))}
                  ${t.link ? `<a href="${esc(t.link)}" target="_blank" rel="noopener" style="color:var(--n-blue);margin-left:4px;">링크↗</a>` : ""}
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderHome(root) {
    const kpiById = id => state.kpis.find(k => k.id === id) || { current: "-", progress: 0 };
    const kCvr = kpiById("kpi_cvr");
    const kRev = kpiById("kpi_rev");
    const kAsset = kpiById("kpi_asset");
    const kAb = kpiById("kpi_ab");
    const kSurvey = kpiById("kpi_survey");
    const doneAssetCount = state.assets20.filter(a => a.done).length;

    const docTabs = ["전체", "PD님 공유 기준 자료", "회의록", "A/B 배포", "김은혜", "신정민", "이정훈", "김소영"];
    const filteredDocs = state.docs.filter(d => {
      const q = ui.docQuery.trim().toLowerCase();
      if (q) {
        const hay = `${d.title} ${d.summary || ""} ${(d.authors || []).join(" ")} ${d.category || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (ui.docFilter === "전체") return true;
      if (ui.docFilter === "PD님 공유 기준 자료") return (d.authors || []).some(a => a.includes("PD")) || (d.category || "").includes("PD");
      if (ui.docFilter === "회의록") return (d.category || "").includes("회의") || d.title.includes("회의") || d.title.includes("미팅");
      if (ui.docFilter === "A/B 배포") return (d.category || "").includes("A/B") || d.title.includes("A/B");
      return (d.authors || []).includes(ui.docFilter) || (d.authors || []).includes("1팀 전체");
    });

    const baseLines = (state.notice || SEED.defaultNotice)
      .split("\n")
      .map(s => s.replace(/^[•\-]\s*/, "").trim())
      .filter(Boolean);

    const teamItems = baseLines.map((txt, idx) => {
      const key = "base_" + idx + "_" + txt.slice(0, 14);
      const resMeta = state.resolvedNoticeMap && state.resolvedNoticeMap[key];
      const bullet = txt.startsWith("•") ? txt : `• ${txt}`;
      return {
        kind: "team",
        id: key,
        badge: "1팀 공지",
        badgeClass: "gray",
        timeLabel: "",
        summary: bullet,
        text: txt,
        hasRawToggle: false,
        permalink: "",
        resolved: Boolean(resMeta),
        resolvedMeta: resMeta || null
      };
    });

    const slackItems = (ui.slackNotices || []).map(n => {
      const isPd = /pd|피디|박정근/i.test(n.author || "") || String(n.source || "").includes("slack");
      const raw = String(n.text || "").trim();
      const sum = String(n.summary || "").trim() || (raw.startsWith("•") ? raw : `• ${raw}`);
      const normSum = sum.replace(/^[•\-\s]+/gm, "").trim();
      const normRaw = raw.replace(/^[•\-\s]+/gm, "").trim();
      const hasRawToggle = Boolean(raw) && (normRaw !== normSum || raw.includes("\n") || raw.length > 90);
      return {
        kind: "slack",
        id: n.id,
        badge: isPd ? `PD님 공지 (${n.author || "슬랙"})` : (n.author || "1팀 공지"),
        badgeClass: isPd ? "red" : "blue",
        timeLabel: formatKstTime(n.tsIso),
        summary: sum,
        text: raw,
        hasRawToggle,
        permalink: n.permalink || "",
        resolved: Boolean(n.resolved),
        resolvedMeta: n.resolvedMeta || null
      };
    });

    const allNoticeItems = [...slackItems, ...teamItems];
    const activeNotices = allNoticeItems.filter(x => !x.resolved);
    const resolvedNotices = allNoticeItems.filter(x => x.resolved);

    root.innerHTML = `
      <div class="n-page-header">
        <div class="n-page-header-main">
          <span class="n-page-icon">⚡</span>
          <h1 class="n-page-title">코지비트 1팀 통합 대시보드</h1>
          <p class="n-page-desc">복정제형 · 필메프 5기 · 좌측에서 본인 이름을 고르고 우측 상단 <strong>잠금 해제</strong>를 누르면 팀원 누구나 수정·저장할 수 있습니다.</p>
        </div>
        ${renderFoldAllBtn(["home_notice", "home_kpi", "home_cal", "home_docs"])}
      </div>

      <div class="n-callout yellow" style="flex-direction:column;gap:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;width:100%;gap:8px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button class="n-sec-toggle" data-sec-toggle="home_notice" title="클릭하여 공지 메뉴 접기/펼치기">
              <span class="n-caret">${secCaret("home_notice")}</span>
              <span class="n-callout-ico">📌</span>
              <strong>이번 주 1팀 핵심 공지 & PD님 슬랙 공지 (미해결 ${activeNotices.length}건)</strong>
            </button>
            ${ui.slackLastChecked ? `<span style="font-size:11.5px;color:var(--n-muted);">· 최근 슬랙 확인 ${esc(formatKstTime(ui.slackLastChecked))}</span>` : ""}
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <button class="n-btn" data-sec-toggle="home_notice" style="padding:3px 8px;font-size:11.5px;color:var(--n-muted);">${isSecCollapsed("home_notice") ? "펼치기 ▾" : "접기 ▴"}</button>
            <button class="n-btn n-btn-primary" id="addNoticeItemBtn" style="padding:3px 9px;font-size:12px;">+ 공지 추가</button>
            <button class="n-btn" id="editNoticeBtn" style="padding:3px 9px;font-size:12px;">✏️ 기본공지 편집</button>
          </div>
        </div>

        <div class="n-sec-body ${isSecCollapsed("home_notice") ? "collapsed" : ""}" style="width:100%;">
        ${activeNotices.length ? `
          <div style="display:flex;flex-direction:column;gap:6px;width:100%;">
            ${activeNotices.map(item => {
              const isExpanded = Boolean(ui.expandedNotices[item.id]);
              return `
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;background:rgba(255,255,255,0.82);border:1px solid rgba(0,0,0,0.06);border-radius:6px;padding:8px 11px;">
                  <div style="min-width:0;flex:1;">
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;">
                      <span class="n-tag ${item.badgeClass}">${esc(item.badge)}</span>
                      ${item.timeLabel ? `<span style="font-size:11.3px;color:var(--n-muted);">${esc(item.timeLabel)}</span>` : ""}
                      ${item.hasRawToggle ? `<button class="n-btn" data-toggle-raw="${esc(item.id)}" style="padding:1px 7px;font-size:11.2px;color:var(--n-text);">${isExpanded ? "원문 접기 ▴" : "원문 보기 ▾"}</button>` : ""}
                      ${item.permalink ? `<a href="${esc(item.permalink)}" target="_blank" rel="noopener" style="font-size:11.3px;color:var(--n-blue);text-decoration:none;font-weight:600;">슬랙 링크 ↗</a>` : ""}
                    </div>
                    <div style="white-space:pre-line;line-height:1.52;font-size:13.1px;">${esc(item.summary)}</div>
                    ${(item.hasRawToggle && isExpanded) ? `
                      <div style="margin-top:7px;padding:8px 10px;border-radius:5px;background:var(--n-sidebar);border:1px solid var(--n-border);white-space:pre-line;font-size:12.4px;line-height:1.58;color:var(--n-text);">
                        <div style="font-size:11px;font-weight:700;color:var(--n-muted);margin-bottom:3px;">슬랙 원문 전체</div>${esc(item.text)}
                      </div>
                    ` : ""}
                  </div>
                  <button class="n-btn" data-resolve-kind="${item.kind}" data-resolve-id="${esc(item.id)}" style="padding:3px 9px;font-size:11.8px;flex-shrink:0;color:var(--n-green);border-color:#B7D9C4;background:#fff;" title="확인·처리가 끝난 공지를 목록에서 숨깁니다">✓ 해결</button>
                </div>
              `;
            }).join("")}
          </div>
        ` : `
          <div style="font-size:13px;color:var(--n-muted);padding:4px 2px;">✨ 현재 미해결 공지가 모두 처리되었습니다!</div>
        `}
        </div>
      </div>

      ${resolvedNotices.length ? `
        <details class="n-toggle" style="margin-top:-6px;margin-bottom:14px;">
          <summary style="padding:6px 12px;font-size:12px;color:var(--n-muted);font-weight:500;">✓ 해결 완료된 공지 ${resolvedNotices.length}건 다시 보기 / 복원</summary>
          <div class="n-toggle-body" style="display:flex;flex-direction:column;gap:6px;">
            ${resolvedNotices.map(item => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:5px 0;border-bottom:1px solid var(--n-border);font-size:12.3px;color:var(--n-muted);">
                <div style="text-decoration:line-through;white-space:pre-line;flex:1;">[${esc(item.badge)}] ${esc(item.summary)}</div>
                <span style="font-size:11px;white-space:nowrap;">${esc(item.resolvedMeta?.by || "")} 해결</span>
                <button class="n-btn" data-unresolve-kind="${item.kind}" data-unresolve-id="${esc(item.id)}" style="padding:2px 7px;font-size:11px;">↩ 복원</button>
              </div>
            `).join("")}
          </div>
        </details>
      ` : ""}

      <details class="n-toggle">
        <summary>🔗 자주 쓰는 공식 링크 9선 & 1팀 역할 분담 펼치기</summary>
        <div class="n-toggle-body">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;margin-bottom:12px;">
            ${SEED.members.map(m => `
              <div style="padding:8px 10px;border:1px solid var(--n-border);border-radius:6px;background:var(--n-sidebar);">
                <strong style="color:${esc(m.color)};">${esc(m.id)}</strong>
                <div style="font-size:12px;color:var(--n-muted);">${esc(m.role)}</div>
              </div>
            `).join("")}
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px;">
            ${SEED.quickLinks.map(l => `
              <a href="${esc(l.url)}" target="_blank" rel="noopener" style="text-decoration:none;padding:9px 11px;border:1px solid var(--n-border);border-radius:7px;display:block;background:#fff;">
                <div style="font-weight:700;font-size:13px;color:var(--n-blue);">${esc(l.title)} ↗</div>
                <div style="font-size:11.8px;color:var(--n-muted);">${esc(l.note)}</div>
              </a>
            `).join("")}
          </div>
        </div>
      </details>

      <div class="n-h2 ${isSecCollapsed("home_kpi") ? "is-collapsed" : ""}">
        <button class="n-sec-toggle" data-sec-toggle="home_kpi" title="클릭하여 접기/펼치기">
          <span class="n-caret">${secCaret("home_kpi")}</span>
          <span>📊 누적 KPI 달성 현황 (노션 2~8주차 마스터 기준)</span>
        </button>
        <button class="n-btn" id="unlockKpiBtn">${ui.unlocked ? "✅ 표 안의 실측값·달성률 직접 수정 가능" : "✏️ KPI 수치 수정"}</button>
      </div>

      <div class="n-sec-body ${isSecCollapsed("home_kpi") ? "collapsed" : ""}">
      <div class="kpi-visual-grid">
        <div class="kpi-vcard">
          <small>최종 구매 전환율 (목표 1.3배)</small>
          <b>${esc(kCvr.current)}</b>
          <div class="n-bar"><div class="n-bar-fill coral" style="width:${Math.min(100, Number(kCvr.progress) || 0)}%"></div></div>
        </div>
        <div class="kpi-vcard">
          <small>리뷰·문의 분석 (목표 300건)</small>
          <b>${esc(kRev.current)}</b>
          <div class="n-bar"><div class="n-bar-fill done" style="width:${Math.min(100, Number(kRev.progress) || 100)}%"></div></div>
        </div>
        <div class="kpi-vcard">
          <small>개선 소재 20건 (상세+3:4 썸네일)</small>
          <b>${doneAssetCount} / 20건</b>
          <div class="n-bar"><div class="n-bar-fill done" style="width:${Math.min(100, Math.round((doneAssetCount / 20) * 100))}%"></div></div>
        </div>
        <div class="kpi-vcard">
          <small>A/B 테스트 (최종 5회 · 4주 1회)</small>
          <b>${esc(kAb.current)}</b>
          <div class="n-bar"><div class="n-bar-fill" style="width:${Math.min(100, Number(kAb.progress) || 20)}%"></div></div>
        </div>
        <div class="kpi-vcard">
          <small>고객 설문 (4주 50 · 최종 100건)</small>
          <b>${esc(kSurvey.current)}</b>
          <div class="n-bar"><div class="n-bar-fill" style="width:${Math.min(100, Number(kSurvey.progress) || 25)}%"></div></div>
        </div>
      </div>

      <div class="n-table-wrap">
        <table class="n-table">
          <thead>
            <tr>
              <th>구분</th>
              <th>지표명</th>
              <th>최종 목표</th>
              <th>2주</th>
              <th>3주</th>
              <th style="background:#FFF8DB;color:#8A5A00;">4주 (~12/31) 📍</th>
              <th>5주</th>
              <th>6주</th>
              <th>7주</th>
              <th>8주</th>
              <th style="min-width:125px;">현재 실측값</th>
              <th style="width:82px;">달성률(%)</th>
            </tr>
          </thead>
          <tbody>
            ${state.kpis.map((k, idx) => `
              <tr>
                <td><span class="n-tag ${k.type === "기본" ? "blue" : "purple"}">${esc(k.type)}</span></td>
                <td style="font-weight:700;white-space:nowrap;">${esc(k.name)}</td>
                <td style="font-weight:600;">${esc(k.finalGoal)}</td>
                <td style="color:var(--n-muted);">${esc(k.w2)}</td>
                <td style="color:var(--n-muted);">${esc(k.w3)}</td>
                <td class="wk-cur">${esc(k.w4)}</td>
                <td>${esc(k.w5)}</td>
                <td>${esc(k.w6)}</td>
                <td>${esc(k.w7)}</td>
                <td>${esc(k.w8)}</td>
                <td>
                  ${ui.unlocked
                    ? `<input class="inp" data-kpi-cur="${idx}" value="${esc(k.current)}" style="padding:3px 6px;font-size:12px;font-weight:600;" />`
                    : `<span style="font-weight:700;color:var(--n-blue);">${esc(k.current)}</span>`}
                </td>
                <td>
                  ${ui.unlocked
                    ? `<input class="inp" type="number" min="0" max="100" data-kpi-prog="${idx}" value="${Number(k.progress) || 0}" style="padding:3px 6px;font-size:12px;width:64px;" />`
                    : `<span class="n-tag ${Number(k.progress) >= 100 ? "green" : "gray"}">${Number(k.progress) || 0}%</span>`}
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
      </div>

      <div class="n-h2 ${isSecCollapsed("home_cal") ? "is-collapsed" : ""}">
        <button class="n-sec-toggle" data-sec-toggle="home_cal" title="클릭하여 접기/펼치기">
          <span class="n-caret">${secCaret("home_cal")}</span>
          <span>📅 1팀 공동 일정 · 할 일 달력 (${state.tasks.length}건)</span>
        </button>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="n-btn n-btn-primary" id="addTaskBtn">+ 일정 추가</button>
        </div>
      </div>

      <div class="n-sec-body ${isSecCollapsed("home_cal") ? "collapsed" : ""}">
      <div class="cal-toolbar">
        <div style="display:flex;align-items:center;gap:6px;">
          <button class="n-btn" id="calPrevBtn">◀</button>
          <strong style="font-size:15px;min-width:110px;text-align:center;">${ui.calYear}년 ${ui.calMonth}월</strong>
          <button class="n-btn" id="calNextBtn">▶</button>
          <button class="n-btn" id="calTodayBtn">오늘</button>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <select class="inp" id="calAssigneeSel" style="width:auto;padding:4px 8px;font-size:12.5px;">
            ${["전체", "신정민", "이정훈", "김소영", "김은혜"].map(a => `<option value="${a}" ${ui.calAssignee === a ? "selected" : ""}>담당: ${a}</option>`).join("")}
          </select>
          <button class="n-btn ${ui.calMode === "calendar" ? "n-btn-primary" : ""}" id="calModeGrid">달력 보기</button>
          <button class="n-btn ${ui.calMode === "list" ? "n-btn-primary" : ""}" id="calModeList">목록 보기</button>
        </div>
      </div>

      ${ui.calMode === "calendar" ? renderCalendarCells() : renderCalendarList()}
      </div>

      <div class="n-h2 ${isSecCollapsed("home_docs") ? "is-collapsed" : ""}">
        <button class="n-sec-toggle" data-sec-toggle="home_docs" title="클릭하여 접기/펼치기">
          <span class="n-caret">${secCaret("home_docs")}</span>
          <span>🗂️ 자료조사 · 회의록 아카이브 (${filteredDocs.length}건)</span>
        </button>
        <div style="display:flex;gap:6px;align-items:center;">
          <input class="inp" id="docSearchInp" value="${esc(ui.docQuery)}" placeholder="자료 제목·키워드 검색" style="width:190px;padding:4px 8px;font-size:12.5px;" />
          <button class="n-btn n-btn-primary" id="addDocBtn">+ 자료 추가</button>
        </div>
      </div>

      <div class="n-sec-body ${isSecCollapsed("home_docs") ? "collapsed" : ""}">
      <div class="n-db-tabs" id="docFilterTabs">
        ${docTabs.map(t => `<button class="n-db-tab ${ui.docFilter === t ? "active" : ""}" data-doc-tab="${esc(t)}">${esc(t)}</button>`).join("")}
      </div>

      <div class="n-table-wrap">
        <table class="n-table">
          <thead>
            <tr>
              <th style="width:72px;">주차</th>
              <th style="width:110px;">분류</th>
              <th>자료 제목</th>
              <th style="width:125px;">작성/공유</th>
              <th>한 줄 요약</th>
              <th style="width:92px;">날짜</th>
              <th style="width:72px;text-align:center;">열기</th>
            </tr>
          </thead>
          <tbody>
            ${filteredDocs.map(d => {
              const isCustom = String(d.id).startsWith("cdoc_");
              return `
                <tr>
                  <td><span class="n-tag">${esc(d.week || "-")}</span></td>
                  <td><span class="n-tag ${/PD|A\/B/.test(d.category || "") ? "red" : (/회의/.test(d.category || "") ? "yellow" : "blue")}">${esc(d.category || "팀 자료")}</span></td>
                  <td style="font-weight:600;">
                    <a href="${esc(d.link || SEED.notionUrl)}" target="_blank" rel="noopener" style="text-decoration:none;color:var(--n-text);">${esc(d.title)}</a>
                    ${isCustom ? `<button class="n-btn" data-edit-doc="${esc(d.id)}" style="padding:1px 6px;font-size:11px;margin-left:6px;">수정</button>` : ""}
                  </td>
                  <td>${(d.authors || []).map(a => `<span class="n-tag">${esc(a)}</span>`).join(" ")}</td>
                  <td style="color:var(--n-muted);font-size:12px;">${esc(d.summary || "")}</td>
                  <td style="color:var(--n-muted);white-space:nowrap;">${esc(d.date || "")}</td>
                  <td style="text-align:center;">
                    <a class="n-btn" href="${esc(d.link || SEED.notionUrl)}" target="_blank" rel="noopener" style="padding:3px 8px;font-size:11.5px;">열기 ↗</a>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
      </div>

      <details class="n-toggle" style="margin-top:22px;">
        <summary>🕘 최근 팀원 수정 기록 (${state.logs.length}건)</summary>
        <div class="n-toggle-body" style="max-height:190px;overflow:auto;font-size:12.3px;">
          ${state.logs.slice(0, 20).map(l => `
            <div style="padding:4px 0;border-bottom:1px solid var(--n-border);display:flex;gap:10px;">
              <span style="color:var(--n-muted);white-space:nowrap;">${esc(l.time)}</span>
              <strong style="white-space:nowrap;">${esc(l.actor)}</strong>
              <span>${esc(l.msg)}</span>
            </div>
          `).join("")}
        </div>
      </details>
    `;

    // Bind Home Events
    document.getElementById("editNoticeBtn").onclick = openEditNoticeModal;
    document.getElementById("addNoticeItemBtn").onclick = openAddNoticeModal;

    root.querySelectorAll("[data-toggle-raw]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.toggleRaw;
        ui.expandedNotices[id] = !ui.expandedNotices[id];
        render();
      };
    });

    root.querySelectorAll("[data-resolve-id]").forEach(btn => {
      btn.onclick = () => {
        requireUnlock(async () => {
          const id = btn.dataset.resolveId;
          const kind = btn.dataset.resolveKind;
          if (kind === "slack") {
            const target = ui.slackNotices.find(n => n.id === id);
            if (target) {
              target.resolved = true;
              target.resolvedMeta = { by: ui.actor, at: new Date().toISOString() };
            }
            render();
            await fetch("/api/slack", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "resolve", id, resolved: true, actor: ui.actor })
            });
          } else {
            state.resolvedNoticeMap = state.resolvedNoticeMap || {};
            state.resolvedNoticeMap[id] = { by: ui.actor, at: new Date().toISOString() };
            render();
            await persistState(true);
          }
          addLog(`공지 해결 완료 처리 (${id.slice(0, 14)})`);
          showToast("✓ 해결 완료되어 상단 공지에서 숨겨졌습니다");
        });
      };
    });

    root.querySelectorAll("[data-unresolve-id]").forEach(btn => {
      btn.onclick = () => {
        requireUnlock(async () => {
          const id = btn.dataset.unresolveId;
          const kind = btn.dataset.unresolveKind;
          if (kind === "slack") {
            const target = ui.slackNotices.find(n => n.id === id);
            if (target) target.resolved = false;
            render();
            await fetch("/api/slack", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "resolve", id, resolved: false, actor: ui.actor })
            });
          } else {
            if (state.resolvedNoticeMap) delete state.resolvedNoticeMap[id];
            render();
            await persistState(true);
          }
          showToast("↩ 공지가 다시 상단에 복원되었습니다");
        });
      };
    });
    document.getElementById("unlockKpiBtn").onclick = () => {
      if (!ui.unlocked) requireUnlock(() => render());
      else persistState(false);
    };

    root.querySelectorAll("[data-kpi-cur]").forEach(inp => {
      inp.onchange = () => {
        const idx = Number(inp.dataset.kpiCur);
        state.kpis[idx].current = inp.value.trim();
        addLog(`KPI 실측값 수정 (${state.kpis[idx].name} → ${state.kpis[idx].current})`);
        persistState(true);
        render();
      };
    });
    root.querySelectorAll("[data-kpi-prog]").forEach(inp => {
      inp.onchange = () => {
        const idx = Number(inp.dataset.kpiProg);
        state.kpis[idx].progress = Math.max(0, Math.min(100, Number(inp.value) || 0));
        addLog(`KPI 달성률 수정 (${state.kpis[idx].name} → ${state.kpis[idx].progress}%)`);
        persistState(true);
        render();
      };
    });

    document.getElementById("addTaskBtn").onclick = () => openTaskModal(null, todayStr);
    document.getElementById("calPrevBtn").onclick = () => {
      ui.calMonth--;
      if (ui.calMonth < 1) { ui.calMonth = 12; ui.calYear--; }
      render();
    };
    document.getElementById("calNextBtn").onclick = () => {
      ui.calMonth++;
      if (ui.calMonth > 12) { ui.calMonth = 1; ui.calYear++; }
      render();
    };
    document.getElementById("calTodayBtn").onclick = () => {
      ui.calYear = Number(todayStr.slice(0, 4)) || 2026;
      ui.calMonth = Number(todayStr.slice(5, 7)) || 12;
      render();
    };
    document.getElementById("calAssigneeSel").onchange = e => {
      ui.calAssignee = e.target.value;
      render();
    };
    document.getElementById("calModeGrid").onclick = () => { ui.calMode = "calendar"; render(); };
    document.getElementById("calModeList").onclick = () => { ui.calMode = "list"; render(); };

    root.querySelectorAll("[data-quick-add]").forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        openTaskModal(null, btn.dataset.quickAdd);
      };
    });
    root.querySelectorAll("[data-task-id]").forEach(el => {
      el.onclick = e => {
        e.preventDefault();
        e.stopPropagation();
        openTaskModal(el.dataset.taskId);
      };
    });
    root.querySelectorAll("[data-toggle-task]").forEach(chk => {
      chk.onchange = () => {
        if (!ui.unlocked) {
          chk.checked = !chk.checked;
          requireUnlock(() => {});
          return;
        }
        const t = state.tasks.find(x => x.id === chk.dataset.toggleTask);
        if (!t) return;
        t.done = chk.checked;
        t.status = t.done ? "완료" : "할 일";
        if (t.notionPageId) pushNotionAction({ action: "toggle_task", notionPageId: t.notionPageId, done: t.done });
        addLog(`일정 ${t.done ? "완료" : "미완료"} 체크: ${t.title}`);
        persistState(true);
        render();
      };
    });

    document.getElementById("addDocBtn").onclick = () => openAddDocModal(null);
    const docInp = document.getElementById("docSearchInp");
    docInp.oninput = e => {
      ui.docQuery = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const nextInp = document.getElementById("docSearchInp");
      if (nextInp) { nextInp.focus(); nextInp.setSelectionRange(pos, pos); }
    };
    root.querySelectorAll("[data-doc-tab]").forEach(btn => {
      btn.onclick = () => { ui.docFilter = btn.dataset.docTab; render(); };
    });
    root.querySelectorAll("[data-edit-doc]").forEach(btn => {
      btn.onclick = () => openAddDocModal(btn.dataset.editDoc);
    });
  }

  // =========================================================================
  // TAB 2: A/B TEST & 1080x1440 THUMBNAILS & ASSETS 20
  // =========================================================================
  async function loadLiveAnalytics(showFeedback) {
    ui.ga4Loading = true;
    if (ui.tab === "ab") render();
    try {
      const r = await fetch("/api/events", { cache: "no-store" });
      if (r.ok) {
        const j = await r.json();
        ui.ga4Data = j;
        ui.ga4LastFetched = new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
        ui.ga4Loading = false;
        if (ui.tab === "ab") render();
        if (showFeedback) showToast(`📊 실시간 분석 업데이트 완료 (누적 이벤트 ${j.counts?.all || 0}건)`);
        return;
      }
    } catch {}
    ui.ga4Loading = false;
    if (ui.tab === "ab") render();
    if (showFeedback) showToast("⚠️ 실시간 분석 데이터를 불러오지 못했습니다");
  }

  function renderGa4ScoreboardHtml(roundObj) {
    const d = ui.ga4Data;
    if (!d) {
      return `<div class="n-callout gray"><span class="n-callout-ico">⏳</span><div>실시간 GA4 데이터를 불러오는 중입니다...</div></div>`;
    }

    const rId = roundObj.id || "r1";
    const pkg = (d.rounds && d.rounds[rId]) ? d.rounds[rId] : (rId === "r1" ? d : { counts: { all: 0, customer: 0, teamTest: 0 }, customer: { totalSessions: 0 }, all: { totalSessions: 0 } });
    const targets = roundObj.targets || { bounce: 55, scroll: 40, cta: 18 };

    const hasCustomer = (pkg.customer?.totalSessions || 0) > 0;
    const effectiveScope = ui.ga4Scope === "auto" ? (hasCustomer ? "customer" : "all") : ui.ga4Scope;
    const sum = effectiveScope === "customer" ? pkg.customer : pkg.all;
    const A = sum?.A || { sessions: 0, uniqueVisitors: 0, bounce10sRate: 0, stay10sRate: 0, scroll40Rate: 0, scroll40Count: 0, ctaRate: 0, ctaTotalClicks: 0, ctaUniqueSessions: 0, avgStaySec: 0, scrollLadder: [], ctaBreakdown: [] };
    const B = sum?.B || { sessions: 0, uniqueVisitors: 0, bounce10sRate: 0, stay10sRate: 0, scroll40Rate: 0, scroll40Count: 0, ctaRate: 0, ctaTotalClicks: 0, ctaUniqueSessions: 0, avgStaySec: 0, scrollLadder: [], ctaBreakdown: [] };

    const targetScrollMilestone = [25, 40, 50, 70, 80, 100].includes(targets.scroll) ? targets.scroll : 40;
    const aScrollTargetRate = (A.scrollLadder?.find(x => x.milestone === targetScrollMilestone)?.rate) ?? A.scroll40Rate ?? 0;
    const bScrollTargetRate = (B.scrollLadder?.find(x => x.milestone === targetScrollMilestone)?.rate) ?? B.scroll40Rate ?? 0;

    let winnerText = `${roundObj.shortTab} 전용 UTM(utm_campaign=${roundObj.campaignKey}) 유입 시 다른 회차와 섞이지 않고 이곳에만 실시간 집계됩니다.`;
    if (A.sessions + B.sessions > 0) {
      if (A.ctaRate > B.ctaRate) winnerText = `[${roundObj.shortTab}] 구매 CTA 클릭률 우세: A안 (${A.ctaRate}%) > B안 (${B.ctaRate}%)`;
      else if (B.ctaRate > A.ctaRate) winnerText = `[${roundObj.shortTab}] 구매 CTA 클릭률 우세: B안 (${B.ctaRate}%) > A안 (${A.ctaRate}%)`;
      else if (aScrollTargetRate !== bScrollTargetRate) {
        winnerText = aScrollTargetRate > bScrollTargetRate
          ? `[${roundObj.shortTab}] 구매 클릭 동률 · ${targetScrollMilestone}% 스크롤 우세: A안 (${aScrollTargetRate}%) > B안 (${bScrollTargetRate}%)`
          : `[${roundObj.shortTab}] 구매 클릭 동률 · ${targetScrollMilestone}% 스크롤 우세: B안 (${bScrollTargetRate}%) > A안 (${aScrollTargetRate}%)`;
      } else {
        winnerText = `[${roundObj.shortTab}] 현재 A안(${A.sessions}명) · B안(${B.sessions}명) 진행 중`;
      }
    }

    const ctaRows = (A.ctaBreakdown || []).map((item, i) => {
      const bClicks = (B.ctaBreakdown && B.ctaBreakdown[i]) ? B.ctaBreakdown[i].clicks : 0;
      return { id: item.id, label: item.label, aClicks: item.clicks, bClicks, total: item.clicks + bClicks };
    });

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;margin:20px 0 8px;flex-wrap:wrap;gap:8px;border-bottom:1px solid var(--n-border);padding-bottom:5px;">
        <button class="n-sec-toggle" data-sec-toggle="ab_ga4" style="font-size:15px;font-weight:700;" title="클릭하여 접기/펼치기">
          <span class="n-caret">${secCaret("ab_ga4")}</span>
          <span>2. ${esc(roundObj.shortTab)} 실시간 GA4 비교표 (${esc(SEED.ga4Id)} · 회차 분리 집계)</span>
        </button>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          <button class="n-btn ${effectiveScope === "customer" ? "n-btn-primary" : ""}" id="ga4ScopeCustomerBtn" style="padding:3px 8px;font-size:12px;">실제 고객만 (${pkg.customer?.totalSessions || 0})</button>
          <button class="n-btn ${effectiveScope === "all" ? "n-btn-primary" : ""}" id="ga4ScopeAllBtn" style="padding:3px 8px;font-size:12px;">팀 테스트 포함 (${pkg.all?.totalSessions || 0})</button>
          <button class="n-btn" id="ga4RefreshBtn" style="padding:3px 8px;font-size:12px;">${ui.ga4Loading ? "갱신 중..." : "🔄 새로고침"}</button>
          <button class="n-btn" id="ga4ApplyToKpiBtn" style="padding:3px 8px;font-size:12px;">📥 이 회차 결과로 저장</button>
        </div>
      </div>

      <div class="n-sec-body ${isSecCollapsed("ab_ga4") ? "collapsed" : ""}">
      <div class="n-callout gray" style="padding:9px 13px;margin-bottom:10px;justify-content:space-between;align-items:center;flex-wrap:wrap;">
        <div>
          <strong>${esc(winnerText)}</strong>
          <span style="font-size:11.8px;color:var(--n-muted);margin-left:6px;">(수신 이벤트 ${pkg.counts?.all || 0}건)</span>
        </div>
        <button class="n-btn" id="ga4ClearTestBtn" style="padding:2px 8px;font-size:11.5px;color:var(--n-muted);">🧹 이 회차 테스트 기록 비우기</button>
      </div>

      <div class="n-table-wrap" style="margin-bottom:14px;">
        <table class="n-table">
          <thead>
            <tr>
              <th>측정 지표</th>
              <th style="width:130px;">이 회차 목표</th>
              <th>${esc(roundObj.labelA || "A안")}</th>
              <th>${esc(roundObj.labelB || "B안")}</th>
              <th style="width:110px;">비교</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="font-weight:700;">순 방문 세션 (순 기기)</td>
              <td style="color:var(--n-muted);">유입 모수</td>
              <td><strong>${A.sessions}명</strong> <span style="color:var(--n-muted);">(${A.uniqueVisitors || 0}대 · 평균 ${A.avgStaySec}초)</span></td>
              <td><strong>${B.sessions}명</strong> <span style="color:var(--n-muted);">(${B.uniqueVisitors || 0}대 · 평균 ${B.avgStaySec}초)</span></td>
              <td><span class="n-tag">${A.sessions === B.sessions ? "-" : (A.sessions > B.sessions ? "A안 유입 많음" : "B안 유입 많음")}</span></td>
            </tr>
            <tr>
              <td style="font-weight:700;">접속 후 10초 이탈률</td>
              <td class="wk-cur">${targets.bounce}% 이하</td>
              <td><strong>${A.bounce10sRate}%</strong> <span style="color:var(--n-muted);">(10초 체류 ${A.stay10sRate}%)</span></td>
              <td><strong>${B.bounce10sRate}%</strong> <span style="color:var(--n-muted);">(10초 체류 ${B.stay10sRate}%)</span></td>
              <td><span class="n-tag ${A.sessions + B.sessions && A.bounce10sRate !== B.bounce10sRate ? "green" : ""}">${!(A.sessions + B.sessions) || A.bounce10sRate === B.bounce10sRate ? "-" : (A.bounce10sRate < B.bounce10sRate ? "A안 이탈 적음" : "B안 이탈 적음")}</span></td>
            </tr>
            <tr>
              <td style="font-weight:700;">${targetScrollMilestone}% 스크롤 도달률</td>
              <td class="wk-cur">${targets.scroll}% 이상</td>
              <td><strong>${aScrollTargetRate}%</strong></td>
              <td><strong>${bScrollTargetRate}%</strong></td>
              <td><span class="n-tag ${aScrollTargetRate !== bScrollTargetRate ? "blue" : ""}">${aScrollTargetRate === bScrollTargetRate ? "-" : (aScrollTargetRate > bScrollTargetRate ? "A안 우세" : "B안 우세")}</span></td>
            </tr>
            <tr>
              <td style="font-weight:700;">구매 CTA 클릭률</td>
              <td class="wk-cur">${targets.cta}% 이상</td>
              <td><strong>${A.ctaRate}%</strong> <span style="color:var(--n-muted);">(순 ${A.ctaUniqueSessions}명 · 총 ${A.ctaTotalClicks}클릭)</span></td>
              <td><strong>${B.ctaRate}%</strong> <span style="color:var(--n-muted);">(순 ${B.ctaUniqueSessions}명 · 총 ${B.ctaTotalClicks}클릭)</span></td>
              <td><span class="n-tag ${A.ctaRate !== B.ctaRate ? "red" : ""}">${A.ctaRate === B.ctaRate ? "-" : (A.ctaRate > B.ctaRate ? "🏆 A안 우세" : "🏆 B안 우세")}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      </div>

      <details class="n-toggle">
        <summary>📊 상세 내 7개 구매 버튼 클릭수 · 유입 썸네일별 성적표 · 구글 Looker Studio 차트 펼치기</summary>
        <div class="n-toggle-body">
          <div class="n-table-wrap" style="margin-bottom:14px;">
            <table class="n-table">
              <thead>
                <tr>
                  <th>상세 내 구매 버튼 위치</th>
                  <th style="width:110px;">A안 클릭</th>
                  <th style="width:110px;">B안 클릭</th>
                  <th style="width:110px;">합계</th>
                </tr>
              </thead>
              <tbody>
                ${ctaRows.map(r => `
                  <tr>
                    <td style="font-weight:600;">${esc(r.label)}</td>
                    <td>${r.aClicks}회</td>
                    <td>${r.bClicks}회</td>
                    <td style="font-weight:700;">${r.total}회</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>

          <div class="n-table-wrap" style="margin-bottom:14px;">
            <table class="n-table">
              <thead>
                <tr>
                  <th>시안</th>
                  <th>유입 썸네일 (utm_content)</th>
                  <th>채널 (utm_source)</th>
                  <th>방문</th>
                  <th>10초 이탈률</th>
                  <th>40% 스크롤</th>
                  <th>구매 CTA 클릭률</th>
                </tr>
              </thead>
              <tbody>
                ${(sum?.byUtm?.length ? sum.byUtm : []).map(u => `
                  <tr>
                    <td><span class="n-tag ${u.variant === "A" ? "red" : "blue"}">${u.variant}안</span></td>
                    <td style="font-weight:600;">${esc(u.utm_content)}</td>
                    <td>${esc(u.utm_source)}</td>
                    <td>${u.sessions}명</td>
                    <td>${u.bounce10sRate}%</td>
                    <td>${u.scroll40Rate}%</td>
                    <td style="font-weight:700;">${u.ctaRate}% (${u.ctaCount}명)</td>
                  </tr>
                `).join("") || `<tr><td colspan="7" style="text-align:center;color:var(--n-muted);">이 회차에 집계된 유입 내역이 없습니다.</td></tr>`}
              </tbody>
            </table>
          </div>

          <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;">
            <input class="inp" id="lookerUrlInp" value="${esc(state.lookerEmbedUrl || "")}" placeholder="구글 루커 스튜디오(Looker Studio) 보고서 임베드 URL 붙여넣기" />
            <button class="n-btn n-btn-primary" id="saveLookerUrlBtn">저장</button>
            <a class="n-btn" href="https://analytics.google.com/" target="_blank" rel="noopener">구글 GA4 열기 ↗</a>
          </div>
          ${state.lookerEmbedUrl ? `
            <div style="border:1px solid var(--n-border);border-radius:7px;overflow:hidden;height:500px;background:#fff;">
              <iframe src="${esc(state.lookerEmbedUrl)}" style="width:100%;height:100%;border:0;" allowfullscreen loading="lazy"></iframe>
            </div>
          ` : ""}
        </div>
      </details>
      </div>
    `;
  }

  function syncAbKpiCount() {
    const doneCnt = state.abTests.filter(r => r.status === "완료").length;
    const inProgCnt = state.abTests.filter(r => r.status === "진행중").length;
    const kAb = state.kpis.find(k => k.id === "kpi_ab");
    if (kAb) {
      if (doneCnt > 0 && inProgCnt > 0) kAb.current = `완료 ${doneCnt}회 · 진행 ${inProgCnt}회`;
      else if (doneCnt > 0) kAb.current = `${doneCnt}회 완료`;
      else if (inProgCnt > 0) kAb.current = `${inProgCnt}회 진행중`;
      kAb.progress = Math.min(100, Math.round(((doneCnt + inProgCnt * 0.5) / 5) * 100) || 20);
    }
  }

  function bindGa4ScoreboardEvents(roundIdx) {
    const roundObj = state.abTests[roundIdx] || state.abTests[0];
    const cBtn = document.getElementById("ga4ScopeCustomerBtn");
    const aBtn = document.getElementById("ga4ScopeAllBtn");
    const rBtn = document.getElementById("ga4RefreshBtn");
    const applyBtn = document.getElementById("ga4ApplyToKpiBtn");
    const clrBtn = document.getElementById("ga4ClearTestBtn");
    const saveLookerBtn = document.getElementById("saveLookerUrlBtn");

    if (cBtn) cBtn.onclick = () => { ui.ga4Scope = "customer"; render(); };
    if (aBtn) aBtn.onclick = () => { ui.ga4Scope = "all"; render(); };
    if (rBtn) rBtn.onclick = () => loadLiveAnalytics(true);

    if (applyBtn) {
      applyBtn.onclick = () => {
        requireUnlock(async () => {
          const d = ui.ga4Data;
          if (!d) { showToast("아직 불러온 분석 데이터가 없습니다"); return; }
          const pkg = (d.rounds && d.rounds[roundObj.id]) ? d.rounds[roundObj.id] : d;
          const hasCust = (pkg.customer?.totalSessions || 0) > 0;
          const sum = (ui.ga4Scope === "customer" || (ui.ga4Scope === "auto" && hasCust)) ? pkg.customer : pkg.all;
          const A = sum.A;
          const B = sum.B;
          if (A.sessions + B.sessions === 0) { showToast("이 회차에 반영할 방문 세션이 아직 0건입니다"); return; }

          roundObj.bounce10s = `A ${A.bounce10sRate}% / B ${B.bounce10sRate}%`;
          roundObj.scroll40 = `A ${A.scroll40Rate}% / B ${B.scroll40Rate}%`;
          roundObj.ctaRate = `A ${A.ctaRate}% / B ${B.ctaRate}%`;

          const kBounce = state.kpis.find(k => k.id === "kpi_bounce");
          const kScroll = state.kpis.find(k => k.id === "kpi_scroll");
          const kCta = state.kpis.find(k => k.id === "kpi_cta");
          if (kBounce) kBounce.current = `[${roundObj.shortTab.slice(0, 2)}] A ${A.bounce10sRate}% · B ${B.bounce10sRate}%`;
          if (kScroll) kScroll.current = `[${roundObj.shortTab.slice(0, 2)}] A ${A.scroll40Rate}% · B ${B.scroll40Rate}%`;
          if (kCta) kCta.current = `[${roundObj.shortTab.slice(0, 2)}] A ${A.ctaRate}% · B ${B.ctaRate}%`;

          addLog(`${roundObj.shortTab} 실시간 GA4 수치를 회차 기록 및 홈 KPI 표에 저장`);
          render();
          await persistState(false);
        });
      };
    }

    if (clrBtn) {
      clrBtn.onclick = () => {
        requireUnlock(async () => {
          try {
            const r = await fetch("/api/events", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "reset_team_test", round: roundObj.id })
            });
            if (r.ok) {
              showToast(`🧹 ${roundObj.shortTab} 팀 테스트 데이터만 초기화했습니다`);
              await loadLiveAnalytics(false);
            }
          } catch {}
        });
      };
    }

    if (saveLookerBtn) {
      saveLookerBtn.onclick = () => {
        requireUnlock(async () => {
          const val = (document.getElementById("lookerUrlInp")?.value || "").trim();
          state.lookerEmbedUrl = val;
          addLog(val ? "구글 공식 Looker Studio GA4 차트 임베드 연결" : "Looker Studio 임베드 링크 해제");
          render();
          await persistState(false);
        });
      };
    }
  }

  function buildUtmUrl(thumbId, variantOverride, source, isTeamTest, roundObj) {
    const thumb = SEED.thumbnails.find(t => t.id === thumbId);
    const v = variantOverride || (thumb ? thumb.matchVariant : "a");
    const rObj = roundObj || state.abTests[0];
    const campaign = rObj?.campaignKey || "ab_round1";
    const rawBase = v === "b" ? (rObj?.urlB || `${SEED.abBaseUrl}/b`) : (rObj?.urlA || `${SEED.abBaseUrl}/a`);
    const sep = rawBase.includes("?") ? "&" : "?";
    if (isTeamTest) {
      return `${rawBase}${sep}utm_source=team_test&utm_medium=internal_qa&utm_campaign=${encodeURIComponent(campaign)}&utm_content=${encodeURIComponent(thumb ? thumb.utmContent : "direct_" + v)}&debug=1`;
    }
    const medium = source === "meta_ig" ? "paid_social_3x4" : "organic_share";
    const content = thumb ? thumb.utmContent : `direct_variant_${v}`;
    return `${rawBase}${sep}utm_source=${encodeURIComponent(source)}&utm_medium=${medium}&utm_campaign=${encodeURIComponent(campaign)}&utm_content=${encodeURIComponent(content)}`;
  }

  function openEditAbRoundModal(roundIdx) {
    requireUnlock(() => {
      const r = state.abTests[roundIdx];
      if (!r) return;
      openModal(`
        <div style="width:min(580px, 88vw);">
          <h3 style="margin:0 0 8px;">✏️ ${esc(r.round)} 설정 · 시안 링크 · 승자 결론 수정</h3>
          <p style="margin:0 0 12px;font-size:12.3px;color:var(--n-muted);">각 회차(1~5차)의 실험 가설, A/B 배포 주소, 진행 상태, 승자 결론을 독립적으로 저장합니다.</p>
          <div style="display:flex;flex-direction:column;gap:9px;">
            <div style="display:grid;grid-template-columns:140px 1fr;gap:8px;">
              <div>
                <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">진행 상태</label>
                <select class="inp" id="abrStatus">
                  ${["예정", "진행중", "완료"].map(s => `<option value="${s}" ${r.status === s ? "selected" : ""}>${s}</option>`).join("")}
                </select>
              </div>
              <div>
                <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">실험 가설 (A안 vs B안 비교 변수)</label>
                <input class="inp" id="abrVar" value="${esc(r.variable)}" />
              </div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:8px;">
              <div>
                <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">A안 이름</label>
                <input class="inp" id="abrLabelA" value="${esc(r.labelA || "A안")}" />
              </div>
              <div>
                <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">A안 배포 URL</label>
                <input class="inp" id="abrUrlA" value="${esc(r.urlA || "")}" placeholder="https://..." />
              </div>
            </div>
            <div>
              <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">A안 한 줄 설명</label>
              <input class="inp" id="abrDescA" value="${esc(r.descA || "")}" />
            </div>
            <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:8px;">
              <div>
                <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">B안 이름</label>
                <input class="inp" id="abrLabelB" value="${esc(r.labelB || "B안")}" />
              </div>
              <div>
                <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">B안 배포 URL</label>
                <input class="inp" id="abrUrlB" value="${esc(r.urlB || "")}" placeholder="https://..." />
              </div>
            </div>
            <div>
              <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">B안 한 줄 설명</label>
              <input class="inp" id="abrDescB" value="${esc(r.descB || "")}" />
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
              <div>
                <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">10초 이탈률 기록</label>
                <input class="inp" id="abrBounce" value="${esc(r.bounce10s || "")}" />
              </div>
              <div>
                <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">스크롤 도달률 기록</label>
                <input class="inp" id="abrScroll" value="${esc(r.scroll40 || "")}" />
              </div>
              <div>
                <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">구매 CTA 클릭률 기록</label>
                <input class="inp" id="abrCta" value="${esc(r.ctaRate || "")}" />
              </div>
            </div>
            <div>
              <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">승자 결론 / 다음 회차 반영 메모</label>
              <input class="inp" id="abrWinner" value="${esc(r.winner || r.memo || "")}" placeholder="예: B안 구매 클릭률 21.4%로 승리 → 2차 메인 베이스로 확정" />
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
            <button class="n-btn" onclick="window.closeHubModal()">취소</button>
            <button class="n-btn n-btn-primary" id="abrSaveBtn">회차 저장</button>
          </div>
        </div>
      `);

      document.getElementById("abrSaveBtn").onclick = async () => {
        r.status = document.getElementById("abrStatus").value;
        r.variable = document.getElementById("abrVar").value.trim();
        r.labelA = document.getElementById("abrLabelA").value.trim() || "A안";
        r.urlA = document.getElementById("abrUrlA").value.trim();
        r.descA = document.getElementById("abrDescA").value.trim();
        r.labelB = document.getElementById("abrLabelB").value.trim() || "B안";
        r.urlB = document.getElementById("abrUrlB").value.trim();
        r.descB = document.getElementById("abrDescB").value.trim();
        r.bounce10s = document.getElementById("abrBounce").value.trim();
        r.scroll40 = document.getElementById("abrScroll").value.trim();
        r.ctaRate = document.getElementById("abrCta").value.trim();
        r.winner = document.getElementById("abrWinner").value.trim();
        r.memo = r.winner;
        syncAbKpiCount();
        addLog(`A/B 테스트 ${r.shortTab} 설정·결과 업데이트 (${r.status})`);
        closeModal();
        render();
        await persistState(false);
      };
    });
  }

  function openAddAssetModal(assetIdx) {
    const isEdit = typeof assetIdx === "number" && state.assets20[assetIdx];
    requireUnlock(() => {
      const item = isEdit ? state.assets20[assetIdx] : {
        no: state.assets20.length + 1,
        cat: "상세 신규섹션",
        title: "",
        owner: ui.actor,
        targetIssue: "",
        done: true
      };
      openModal(`
        <div style="width:min(500px, 86vw);">
          <h3 style="margin:0 0 10px;">${isEdit ? `✅ 소재 #${item.no} 수정` : "➕ 개선 소재 항목 추가"}</h3>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <div>
                <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">구분</label>
                <select class="inp" id="amCat">
                  ${["상세 신규섹션", "광고 썸네일 (3:4)", "움짤·영상 소재"].map(c => `<option value="${c}" ${item.cat === c ? "selected" : ""}>${c}</option>`).join("")}
                </select>
              </div>
              <div>
                <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">제작 담당</label>
                <input class="inp" id="amOwner" value="${esc(item.owner)}" />
              </div>
            </div>
            <div>
              <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">소재명 *</label>
              <input class="inp" id="amTitle" value="${esc(item.title)}" placeholder="소재 제목 및 섹션 위치" />
            </div>
            <div>
              <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">해결한 고객 페인포인트 / 진단 근거</label>
              <input class="inp" id="amIssue" value="${esc(item.targetIssue)}" placeholder="예: 70g 강도 의심 해소" />
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
            <button class="n-btn" onclick="window.closeHubModal()">취소</button>
            <button class="n-btn n-btn-primary" id="amSaveBtn">저장</button>
          </div>
        </div>
      `);
      document.getElementById("amSaveBtn").onclick = async () => {
        const title = document.getElementById("amTitle").value.trim();
        if (!title) { showToast("소재명을 입력해 주세요"); return; }
        const nextItem = {
          ...item,
          cat: document.getElementById("amCat").value,
          owner: document.getElementById("amOwner").value.trim() || ui.actor,
          title,
          targetIssue: document.getElementById("amIssue").value.trim()
        };
        if (isEdit) {
          state.assets20[assetIdx] = nextItem;
          addLog(`개선 소재 #${item.no} 수정: ${title}`);
        } else {
          state.assets20.push(nextItem);
          addLog(`개선 소재 추가 (#${nextItem.no}): ${title}`);
        }
        closeModal();
        render();
        await persistState(false);
      };
    });
  }

  function renderAbTab(root) {
    const selectedThumbs = SEED.thumbnails.filter(t => t.selected);
    const candidateThumbs = SEED.thumbnails.filter(t => !t.selected);
    const doneAssets = state.assets20.filter(a => a.done).length;
    const filteredAssets = state.assets20.map((a, idx) => ({ ...a, _idx: idx })).filter(a => {
      if (ui.assetFilter === "전체") return true;
      if (ui.assetFilter === "상세 신규섹션") return (a.cat || "").includes("상세");
      return (a.cat || "").includes("썸네일");
    });

    const validTabs = ["overview", "r1", "r2", "r3", "r4", "r5", "thumbs", "assets"];
    if (!validTabs.includes(ui.abSubTab)) ui.abSubTab = "r1";

    const doneRoundCnt = state.abTests.filter(r => r.status === "완료").length;
    const progRoundCnt = state.abTests.filter(r => r.status === "진행중").length;

    let subHtml = "";
    const activeRoundIdx = state.abTests.findIndex(r => r.id === ui.abSubTab);
    const roundObj = activeRoundIdx >= 0 ? state.abTests[activeRoundIdx] : null;

    if (ui.abSubTab === "overview") {
      subHtml = `
        <div class="n-callout yellow" style="justify-content:space-between;align-items:center;flex-wrap:wrap;">
          <div style="display:flex;gap:10px;align-items:center;">
            <span class="n-callout-ico">📌</span>
            <div>
              <strong>노션 누적 KPI 목표: 총 5회 (4주 1회 → 5주 누적 3회 → 6주 누적 4회 → 7주 최종 5회)</strong>
              <div style="font-size:12.3px;color:var(--n-muted);">현재 완료 ${doneRoundCnt}회 · 진행중 ${progRoundCnt}회 / 각 회차를 클릭하면 해당 회차의 시안·UTM·실시간 GA4 데이터가 독립된 화면으로 열립니다.</div>
            </div>
          </div>
        </div>

        <div class="n-table-wrap">
          <table class="n-table">
            <thead>
              <tr>
                <th style="width:140px;">회차 · 주차</th>
                <th style="width:76px;">상태</th>
                <th>실험 가설 (A안 vs B안)</th>
                <th style="width:130px;">10초 이탈률</th>
                <th style="width:130px;">스크롤 도달률</th>
                <th style="width:130px;">구매 CTA 클릭률</th>
                <th>승자 결론 · 메모</th>
                <th style="width:115px;text-align:center;">열기 · 수정</th>
              </tr>
            </thead>
            <tbody>
              ${state.abTests.map((row, idx) => {
                const stClass = row.status === "완료" ? "green" : (row.status === "진행중" ? "red" : "gray");
                return `
                  <tr>
                    <td style="font-weight:700;">${esc(row.round)}</td>
                    <td><span class="n-tag ${stClass}">${esc(row.status || "예정")}</span></td>
                    <td>${esc(row.variable)}</td>
                    <td>${esc(row.bounce10s)}</td>
                    <td>${esc(row.scroll40)}</td>
                    <td style="font-weight:600;">${esc(row.ctaRate)}</td>
                    <td style="color:var(--n-muted);font-size:12.2px;">${esc(row.winner || row.memo || "")}</td>
                    <td style="text-align:center;white-space:nowrap;">
                      <button class="n-btn n-btn-primary" data-goto-round="${esc(row.id)}" style="padding:3px 8px;font-size:11.5px;">보기 →</button>
                      <button class="n-btn" data-edit-round="${idx}" style="padding:3px 7px;font-size:11px;">수정</button>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      `;
    } else if (roundObj) {
      const stClass = roundObj.status === "완료" ? "green" : (roundObj.status === "진행중" ? "red" : "gray");
      const liveUtmUrl = buildUtmUrl(ui.utmThumbId, ui.utmVariant, ui.utmSource, false, roundObj);
      const testUtmUrl = buildUtmUrl(ui.utmThumbId, ui.utmVariant, ui.utmSource, true, roundObj);
      const testUrlA = roundObj.urlA ? `${roundObj.urlA}${roundObj.urlA.includes("?") ? "&" : "?"}utm_source=team_test&utm_campaign=${roundObj.campaignKey}&debug=1` : "";
      const testUrlB = roundObj.urlB ? `${roundObj.urlB}${roundObj.urlB.includes("?") ? "&" : "?"}utm_source=team_test&utm_campaign=${roundObj.campaignKey}&debug=1` : "";

      subHtml = `
        <div class="n-callout yellow" style="justify-content:space-between;align-items:flex-start;flex-wrap:wrap;">
          <div style="display:flex;gap:10px;align-items:flex-start;max-width:760px;">
            <span class="n-callout-ico">🧪</span>
            <div>
              <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;flex-wrap:wrap;">
                <span class="n-tag ${stClass}">${esc(roundObj.status || "예정")}</span>
                <strong style="font-size:13.5px;">${esc(roundObj.round)}</strong>
                <span style="font-size:11.5px;color:var(--n-muted);">· 분리 추적 태그: <code>utm_campaign=${esc(roundObj.campaignKey)}</code></span>
              </div>
              <div style="font-weight:700;margin-bottom:2px;">가설: ${esc(roundObj.variable)}</div>
              <div style="font-size:12.5px;color:var(--n-muted);">결론/메모: ${esc(roundObj.winner || roundObj.memo || "-")}</div>
            </div>
          </div>
          <button class="n-btn" id="editCurrentRoundBtn">✏️ 이 회차 설정 · URL · 승자 수정</button>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;border-bottom:1px solid var(--n-border);padding-bottom:5px;">
          <button class="n-sec-toggle" data-sec-toggle="ab_links" style="font-size:15px;font-weight:700;" title="클릭하여 접기/펼치기">
            <span class="n-caret">${secCaret("ab_links")}</span>
            <span>1. ${esc(roundObj.shortTab)} 시안 바로가기 (A안 vs B안)</span>
          </button>
          ${(roundObj.urlA && roundObj.urlB) ? `<button class="n-btn" id="toggleIframeBtn">${ui.showAbPreview ? "모바일 미리보기 접기" : "📱 모바일 화면 미리보기"}</button>` : ""}
        </div>

        <div class="n-sec-body ${isSecCollapsed("ab_links") ? "collapsed" : ""}">
        <div class="n-table-wrap" style="margin-bottom:12px;">
          <table class="n-table">
            <thead>
              <tr>
                <th style="width:190px;">시안 구분</th>
                <th>핵심 구성 · 차이점</th>
                <th style="width:270px;">시안 열기 · 링크 복사</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><span class="n-tag red">${esc(roundObj.labelA || "A안")}</span></td>
                <td>${esc(roundObj.descA || "-")}</td>
                <td>
                  ${roundObj.urlA ? `
                    <div style="display:flex;gap:5px;flex-wrap:wrap;">
                      <a class="n-btn n-btn-primary" href="${esc(roundObj.urlA)}" target="_blank" rel="noopener" style="padding:3px 8px;font-size:11.8px;">공식 열기 ↗</a>
                      <a class="n-btn" href="${esc(testUrlA)}" target="_blank" rel="noopener" style="padding:3px 8px;font-size:11.8px;">테스트 열기 ↗</a>
                      ${roundObj.id === "r1" ? `<a class="n-btn" href="https://cozybeat-v3-ab.vercel.app/edit?v=a" target="_blank" rel="noopener" style="padding:3px 8px;font-size:11.8px;color:var(--n-blue);border-color:#B6D8F8;background:var(--n-blue-bg);">✏️ 웹에서 수정 ↗</a>` : ""}
                      <button class="n-btn" onclick="window.copyText('${esc(roundObj.urlA)}', 'A안 URL 복사')" style="padding:3px 8px;font-size:11.8px;">URL 복사</button>
                    </div>
                  ` : `<button class="n-btn" id="regUrlABtn" style="padding:3px 9px;font-size:11.8px;">+ A안 배포 URL 등록</button>`}
                </td>
              </tr>
              <tr>
                <td><span class="n-tag blue">${esc(roundObj.labelB || "B안")}</span></td>
                <td>${esc(roundObj.descB || "-")}</td>
                <td>
                  ${roundObj.urlB ? `
                    <div style="display:flex;gap:5px;flex-wrap:wrap;">
                      <a class="n-btn n-btn-primary" href="${esc(roundObj.urlB)}" target="_blank" rel="noopener" style="padding:3px 8px;font-size:11.8px;">공식 열기 ↗</a>
                      <a class="n-btn" href="${esc(testUrlB)}" target="_blank" rel="noopener" style="padding:3px 8px;font-size:11.8px;">테스트 열기 ↗</a>
                      ${roundObj.id === "r1" ? `<a class="n-btn" href="https://cozybeat-v3-ab.vercel.app/edit?v=b" target="_blank" rel="noopener" style="padding:3px 8px;font-size:11.8px;color:var(--n-blue);border-color:#B6D8F8;background:var(--n-blue-bg);">✏️ 웹에서 수정 ↗</a>` : ""}
                      <button class="n-btn" onclick="window.copyText('${esc(roundObj.urlB)}', 'B안 URL 복사')" style="padding:3px 8px;font-size:11.8px;">URL 복사</button>
                    </div>
                  ` : `<button class="n-btn" id="regUrlBBtn" style="padding:3px 9px;font-size:11.8px;">+ B안 배포 URL 등록</button>`}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        ${(ui.showAbPreview && roundObj.urlA && roundObj.urlB) ? `
          <div class="grid-2" style="margin-bottom:14px;">
            <div>
              <div style="font-size:12px;font-weight:700;margin-bottom:4px;">${esc(roundObj.labelA)}</div>
              <div class="ab-iframe-wrap"><iframe src="${esc(testUrlA)}" loading="lazy" title="A안"></iframe></div>
            </div>
            <div>
              <div style="font-size:12px;font-weight:700;margin-bottom:4px;">${esc(roundObj.labelB)}</div>
              <div class="ab-iframe-wrap"><iframe src="${esc(testUrlB)}" loading="lazy" title="B안"></iframe></div>
            </div>
          </div>
        ` : ""}
        </div>

        ${roundObj.id === "r1" ? `
          <div style="display:flex;justify-content:space-between;align-items:center;margin:16px 0 8px;flex-wrap:wrap;gap:8px;border-bottom:1px solid var(--n-border);padding-bottom:5px;">
            <button class="n-sec-toggle" data-sec-toggle="ab_r1_thumbs" style="font-size:15px;font-weight:700;" title="클릭하여 접기/펼치기">
              <span class="n-caret">${secCaret("ab_r1_thumbs")}</span>
              <span>🖼️ 4주차 선정 광고 썸네일 2종 (1080 × 1440px · 클릭 시 확대)</span>
            </button>
            <a class="n-btn" href="https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=1559-71" target="_blank" rel="noopener" style="padding:3px 9px;font-size:12px;">🎨 피그마 썸네일 보드 ↗</a>
          </div>
          <div class="n-sec-body ${isSecCollapsed("ab_r1_thumbs") ? "collapsed" : ""}">
            <div class="thumb-grid-2" style="margin-bottom:10px;">
              ${selectedThumbs.map(t => {
                const matchedUrl = buildUtmUrl(t.id, t.matchVariant, "meta_ig", false, roundObj);
                const dlName = t.matchVariant === "a" ? "A안_장점1_1080x1440.png" : "B안_신뢰2_1080x1440.png";
                return `
                  <div class="thumb-card">
                    <img class="thumb-img-3x4" src="${esc(t.img)}" alt="${esc(t.title)}" onclick="window.zoomImage('${esc(t.img)}', '${esc(t.code)} — ${esc(t.title)}')" />
                    <div class="thumb-card-body">
                      <div style="display:flex;justify-content:space-between;align-items:center;">
                        <span class="n-tag ${t.matchVariant === "a" ? "red" : "blue"}">${esc(t.code)}</span>
                        <span style="font-size:11.5px;color:var(--n-muted);">${esc(t.matchLabel)}</span>
                      </div>
                      <strong style="font-size:13.6px;">${esc(t.title)}</strong>
                      <div style="font-size:12px;color:var(--n-muted);">${esc(t.memo)}</div>
                      <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:auto;padding-top:6px;">
                        <a class="n-btn n-btn-primary" style="font-size:11.8px;padding:4px 8px;" href="${esc(t.img)}" download="${esc(dlName)}">⬇️ PNG 저장</a>
                        <button class="n-btn" style="font-size:11.8px;padding:4px 8px;" onclick="window.copyText('${esc(matchedUrl)}', '${esc(t.code)} 1차 UTM 복사')">UTM 복사</button>
                        <a class="n-btn" style="font-size:11.8px;padding:4px 8px;" href="${esc(t.figmaNodeUrl)}" target="_blank" rel="noopener">피그마 ↗</a>
                      </div>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
            <details class="n-toggle" style="margin-bottom:14px;">
              <summary>🖼️ 4주차 제작 후보 썸네일 4종 함께 보기 (1080 × 1440px)</summary>
              <div class="n-toggle-body">
                <div class="thumb-grid-4">
                  ${candidateThumbs.map((t, cIdx) => {
                    const matchedUrl = buildUtmUrl(t.id, t.matchVariant, "meta_ig", false, roundObj);
                    const dlName = `4주차_후보_${cIdx + 1}_1080x1440.png`;
                    return `
                      <div class="thumb-card">
                        <img class="thumb-img-3x4" src="${esc(t.img)}" alt="${esc(t.title)}" onclick="window.zoomImage('${esc(t.img)}', '${esc(t.code)} — ${esc(t.title)}')" />
                        <div class="thumb-card-body">
                          <div style="display:flex;justify-content:space-between;align-items:center;">
                            <span class="n-tag">${esc(t.code)}</span>
                            <span style="font-size:11px;color:var(--n-muted);">${esc(t.author)}</span>
                          </div>
                          <strong style="font-size:12.6px;">${esc(t.title)}</strong>
                          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:auto;padding-top:6px;">
                            <a class="n-btn" style="font-size:11.3px;padding:3px 7px;" href="${esc(t.img)}" download="${esc(dlName)}">⬇️ 저장</a>
                            <button class="n-btn" style="font-size:11.3px;padding:3px 7px;" onclick="window.copyText('${esc(matchedUrl)}', '${esc(t.code)} UTM 복사')">UTM</button>
                            <a class="n-btn" style="font-size:11.3px;padding:3px 7px;" href="${esc(t.figmaNodeUrl)}" target="_blank" rel="noopener">피그마 ↗</a>
                          </div>
                        </div>
                      </div>
                    `;
                  }).join("")}
                </div>
              </div>
            </details>
          </div>
        ` : ""}

        <details class="n-toggle" ${roundObj.id === "r1" ? "open" : ""}>
          <summary>🔗 ${esc(roundObj.shortTab)} 전용 UTM 추적 링크 복사기 (${esc(roundObj.campaignKey)} 자동 적용)</summary>
          <div class="n-toggle-body">
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;">
              <div>
                <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">유입 썸네일 선택</label>
                <select class="inp" id="utmThumbSel">
                  ${SEED.thumbnails.map(t => `<option value="${esc(t.id)}" ${ui.utmThumbId === t.id ? "selected" : ""}>${t.selected ? "⭐ " : ""}${esc(t.code)} — ${esc(t.title.slice(0, 18))}</option>`).join("")}
                  <option value="direct_none" ${ui.utmThumbId === "direct_none" ? "selected" : ""}>직접 배포 (썸네일 미지정)</option>
                </select>
              </div>
              <div>
                <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">도착 시안</label>
                <select class="inp" id="utmVariantSel">
                  <option value="a" ${ui.utmVariant === "a" ? "selected" : ""}>${esc(roundObj.labelA || "A안")}</option>
                  <option value="b" ${ui.utmVariant === "b" ? "selected" : ""}>${esc(roundObj.labelB || "B안")}</option>
                </select>
              </div>
              <div>
                <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">배포 채널</label>
                <select class="inp" id="utmSourceSel">
                  <option value="meta_ig" ${ui.utmSource === "meta_ig" ? "selected" : ""}>meta_ig (인스타·메타)</option>
                  <option value="organic" ${ui.utmSource === "organic" ? "selected" : ""}>organic (오가닉·커뮤니티)</option>
                  <option value="kakao" ${ui.utmSource === "kakao" ? "selected" : ""}>kakao (카카오톡)</option>
                  <option value="naver" ${ui.utmSource === "naver" ? "selected" : ""}>naver (네이버 블로그·카페)</option>
                </select>
              </div>
            </div>
            <div class="utm-url-preview">${esc(liveUtmUrl)}</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="n-btn n-btn-primary" id="copyLiveUtmBtn">📋 실제 광고·배포용 링크 복사</button>
              <button class="n-btn" id="copyTestUtmBtn">🛠️ 팀원 테스트용 링크 복사 (team_test 분리)</button>
            </div>
          </div>
        </details>

        ${renderGa4ScoreboardHtml(roundObj)}
      `;
    } else if (ui.abSubTab === "thumbs") {
      const r1 = state.abTests[0];
      subHtml = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px;border-bottom:1px solid var(--n-border);padding-bottom:5px;">
          <button class="n-sec-toggle" data-sec-toggle="th_selected" style="font-size:15px;font-weight:700;">
            <span class="n-caret">${secCaret("th_selected")}</span>
            <span>⭐ 12/30 팀 투표 최종 선정안 (2종 · 1080 × 1440px)</span>
          </button>
          <a class="n-btn" href="https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=1559-71" target="_blank" rel="noopener">🎨 피그마 원본 보드 열기 ↗</a>
        </div>
        <div class="n-sec-body ${isSecCollapsed("th_selected") ? "collapsed" : ""}">
        <div class="thumb-grid-2">
          ${selectedThumbs.map(t => {
            const matchedUrl = buildUtmUrl(t.id, t.matchVariant, "meta_ig", false, r1);
            const dlName = t.matchVariant === "a" ? "A안_장점1_1080x1440.png" : "B안_신뢰2_1080x1440.png";
            return `
              <div class="thumb-card">
                <img class="thumb-img-3x4" src="${esc(t.img)}" alt="${esc(t.title)}" onclick="window.zoomImage('${esc(t.img)}', '${esc(t.code)} — ${esc(t.title)}')" />
                <div class="thumb-card-body">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span class="n-tag ${t.matchVariant === "a" ? "red" : "blue"}">${esc(t.code)}</span>
                    <span style="font-size:11.5px;color:var(--n-muted);">${esc(t.matchLabel)}</span>
                  </div>
                  <strong style="font-size:13.8px;">${esc(t.title)}</strong>
                  <div style="font-size:12px;color:var(--n-muted);">${esc(t.memo)}</div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:auto;padding-top:6px;">
                    <a class="n-btn n-btn-primary" style="font-size:12px;padding:4px 9px;" href="${esc(t.img)}" download="${esc(dlName)}">⬇️ PNG 저장</a>
                    <button class="n-btn" style="font-size:12px;padding:4px 9px;" onclick="window.copyText('${esc(matchedUrl)}', '${esc(t.code)} 1차 UTM 복사')">1차 UTM 복사</button>
                    <a class="n-btn" style="font-size:12px;padding:4px 9px;" href="${esc(t.figmaNodeUrl)}" target="_blank" rel="noopener">피그마 ↗</a>
                  </div>
                </div>
              </div>
            `;
          }).join("")}
        </div>
        </div>

        <div style="border-bottom:1px solid var(--n-border);padding-bottom:5px;margin-bottom:10px;">
          <button class="n-sec-toggle" data-sec-toggle="th_candidates" style="font-size:15px;font-weight:700;">
            <span class="n-caret">${secCaret("th_candidates")}</span>
            <span>후보 시안 아카이브 (4종 · 1080 × 1440px — 3차 썸네일 A/B 테스트 활용 가능)</span>
          </button>
        </div>
        <div class="n-sec-body ${isSecCollapsed("th_candidates") ? "collapsed" : ""}">
        <div class="thumb-grid-4">
          ${candidateThumbs.map(t => {
            const r3 = state.abTests[2] || r1;
            const matchedUrl = buildUtmUrl(t.id, t.matchVariant, "meta_ig", false, r3);
            return `
              <div class="thumb-card">
                <img class="thumb-img-3x4" src="${esc(t.img)}" alt="${esc(t.title)}" onclick="window.zoomImage('${esc(t.img)}', '${esc(t.code)} — ${esc(t.title)}')" />
                <div class="thumb-card-body">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span class="n-tag">${esc(t.code)}</span>
                    <span style="font-size:11px;color:var(--n-muted);">${esc(t.author)}</span>
                  </div>
                  <strong style="font-size:12.8px;">${esc(t.title)}</strong>
                  <div style="display:flex;gap:5px;margin-top:auto;padding-top:6px;">
                    <button class="n-btn" style="font-size:11.5px;padding:3px 7px;" onclick="window.copyText('${esc(matchedUrl)}', '${esc(t.code)} UTM 복사')">UTM 복사</button>
                    <a class="n-btn" style="font-size:11.5px;padding:3px 7px;" href="${esc(t.figmaNodeUrl)}" target="_blank" rel="noopener">피그마 ↗</a>
                  </div>
                </div>
              </div>
            `;
          }).join("")}
        </div>
        </div>
      `;
    } else {
      subHtml = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px;">
          <div style="display:flex;gap:6px;">
            ${["전체", "상세 신규섹션", "광고 썸네일 (3:4)"].map(f => `
              <button class="n-btn ${ui.assetFilter === f ? "n-btn-primary" : ""}" data-asset-tab="${esc(f)}" style="padding:3px 9px;font-size:12px;">${esc(f)}</button>
            `).join("")}
          </div>
          <button class="n-btn n-btn-primary" id="addAssetBtn">+ 소재 항목 추가</button>
        </div>

        <div class="n-table-wrap">
          <table class="n-table">
            <thead>
              <tr>
                <th style="width:48px;text-align:center;">완료</th>
                <th style="width:48px;">No</th>
                <th style="width:125px;">분류</th>
                <th>제작 소재명</th>
                <th style="width:110px;">담당</th>
                <th>해결한 진단 문제</th>
                <th style="width:58px;text-align:center;">수정</th>
              </tr>
            </thead>
            <tbody>
              ${filteredAssets.map(a => `
                <tr>
                  <td style="text-align:center;"><input type="checkbox" data-toggle-asset="${a._idx}" ${a.done ? "checked" : ""} /></td>
                  <td style="font-weight:700;">#${a.no}</td>
                  <td><span class="n-tag ${(a.cat || "").includes("썸네일") ? "red" : "blue"}">${esc(a.cat)}</span></td>
                  <td style="font-weight:600;">${esc(a.title)}</td>
                  <td><span class="n-tag">${esc(a.owner)}</span></td>
                  <td style="color:var(--n-muted);font-size:12px;">${esc(a.targetIssue)}</td>
                  <td style="text-align:center;"><button class="n-btn" data-edit-asset="${a._idx}" style="padding:2px 7px;font-size:11px;">수정</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    const abFoldIds = roundObj ? (roundObj.id === "r1" ? ["ab_links", "ab_r1_thumbs", "ab_ga4"] : ["ab_links", "ab_ga4"]) : (ui.abSubTab === "thumbs" ? ["th_selected", "th_candidates"] : []);
    root.innerHTML = `
      <div class="n-page-header">
        <div class="n-page-header-main">
          <span class="n-page-icon">🧪</span>
          <h1 class="n-page-title">A/B 테스트 (1~5차) · 소재 20건</h1>
          <p class="n-page-desc">노션 최종 목표 <strong>총 5회</strong> (4주 1차 → 5주 2·3차 → 6주 4차 → 7주 5차) · 각 회차 탭마다 시안 링크, UTM, 실시간 GA4 집계가 독립적으로 관리됩니다.</p>
        </div>
        ${abFoldIds.length ? renderFoldAllBtn(abFoldIds) : ""}
      </div>

      <div class="n-db-tabs">
        <button class="n-db-tab ${ui.abSubTab === "overview" ? "active" : ""}" data-ab-sub="overview">📋 1~5차 전체 요약</button>
        ${state.abTests.map(r => {
          const ico = r.status === "완료" ? "✅ " : (r.status === "진행중" ? "🟢 " : "");
          return `<button class="n-db-tab ${ui.abSubTab === r.id ? "active" : ""}" data-ab-sub="${esc(r.id)}">${ico}${esc(r.shortTab)}</button>`;
        }).join("")}
        <button class="n-db-tab ${ui.abSubTab === "thumbs" ? "active" : ""}" data-ab-sub="thumbs">🖼️ 4주 썸네일 6종</button>
        <button class="n-db-tab ${ui.abSubTab === "assets" ? "active" : ""}" data-ab-sub="assets">✅ 소재 (${doneAssets}/${state.assets20.length})</button>
      </div>

      ${subHtml}
    `;

    root.querySelectorAll("[data-ab-sub]").forEach(btn => {
      btn.onclick = () => {
        ui.abSubTab = btn.dataset.abSub;
        render();
        if (ui.abSubTab.startsWith("r")) loadLiveAnalytics(false);
      };
    });

    if (ui.abSubTab === "overview") {
      root.querySelectorAll("[data-goto-round]").forEach(btn => {
        btn.onclick = () => { ui.abSubTab = btn.dataset.gotoRound; render(); loadLiveAnalytics(false); };
      });
      root.querySelectorAll("[data-edit-round]").forEach(btn => {
        btn.onclick = () => openEditAbRoundModal(Number(btn.dataset.editRound));
      });
    } else if (roundObj) {
      bindGa4ScoreboardEvents(activeRoundIdx);
      const editRBtn = document.getElementById("editCurrentRoundBtn");
      if (editRBtn) editRBtn.onclick = () => openEditAbRoundModal(activeRoundIdx);
      const regA = document.getElementById("regUrlABtn");
      if (regA) regA.onclick = () => openEditAbRoundModal(activeRoundIdx);
      const regB = document.getElementById("regUrlBBtn");
      if (regB) regB.onclick = () => openEditAbRoundModal(activeRoundIdx);

      const tBtn = document.getElementById("toggleIframeBtn");
      if (tBtn) tBtn.onclick = () => { ui.showAbPreview = !ui.showAbPreview; render(); };

      const liveUtmUrl = buildUtmUrl(ui.utmThumbId, ui.utmVariant, ui.utmSource, false, roundObj);
      const testUtmUrl = buildUtmUrl(ui.utmThumbId, ui.utmVariant, ui.utmSource, true, roundObj);
      document.getElementById("utmThumbSel").onchange = e => {
        ui.utmThumbId = e.target.value;
        const found = SEED.thumbnails.find(t => t.id === ui.utmThumbId);
        if (found) ui.utmVariant = found.matchVariant;
        render();
      };
      document.getElementById("utmVariantSel").onchange = e => { ui.utmVariant = e.target.value; render(); };
      document.getElementById("utmSourceSel").onchange = e => { ui.utmSource = e.target.value; render(); };
      document.getElementById("copyLiveUtmBtn").onclick = () => window.copyText(liveUtmUrl, `${roundObj.shortTab} 광고·배포용 UTM 복사`);
      document.getElementById("copyTestUtmBtn").onclick = () => window.copyText(testUtmUrl, `${roundObj.shortTab} 팀 테스트용 링크 복사`);
    } else if (ui.abSubTab === "assets") {
      document.getElementById("addAssetBtn").onclick = () => openAddAssetModal(null);
      root.querySelectorAll("[data-asset-tab]").forEach(btn => {
        btn.onclick = () => { ui.assetFilter = btn.dataset.assetTab; render(); };
      });
      root.querySelectorAll("[data-toggle-asset]").forEach(chk => {
        chk.onchange = () => {
          if (!ui.unlocked) { chk.checked = !chk.checked; requireUnlock(() => {}); return; }
          const idx = Number(chk.dataset.toggleAsset);
          state.assets20[idx].done = chk.checked;
          addLog(`개선 소재 #${state.assets20[idx].no} 완료 상태 변경`);
          persistState(true);
          render();
        };
      });
      root.querySelectorAll("[data-edit-asset]").forEach(btn => {
        btn.onclick = () => openAddAssetModal(Number(btn.dataset.editAsset));
      });
    }
  }

  // =========================================================================
  // TAB 3: REVIEWS 261 + EMS COMPLIANCE CHECKER + DIAGNOSIS SUMMARY
  // =========================================================================
  function maskBrandForQuote(txt) {
    return String(txt || "")
      .replace(/애플\s*워치/gi, "○○워치")
      .replace(/애플/g, "○○")
      .replace(/갤럭시\s*워치/gi, "○○워치")
      .replace(/\s+/g, " ")
      .trim();
  }

  function analyzeCompliance(text) {
    let html = esc(text);
    const hits = [];
    SEED.complianceRules.forEach(rule => {
      const re = new RegExp(rule.pattern, "gi");
      const matches = text.match(re);
      if (matches && matches.length) {
        hits.push({ ...rule, matched: Array.from(new Set(matches)).join(", ") });
        html = html.replace(re, m => `<span class="${rule.level === "danger" ? "hl-danger" : "hl-warn"}">${m}</span>`);
      }
    });
    return { html: html.replace(/\n/g, "<br/>"), hits };
  }

  function renderToolsTab(root) {
    const revTags = ["전체", "강도·시원함", "휴대·무선·가벼움", "디자인·워치UI", "겔패드·접착", "선물·부모님", "러너·운동전후", "사무실·일상", "아쉬움·불만VOC"];

    let bodyHtml = "";
    if (ui.toolSubTab === "reviews") {
      const q = ui.revQuery.trim().toLowerCase();
      const matched = reviewsData.filter(r => {
        if (ui.revPhotoOnly && !r.hasPhoto) return false;
        if (ui.revTag !== "전체" && !(r.tags || []).includes(ui.revTag)) return false;
        if (q && !(`${r.text} ${r.author} ${(r.tags || []).join(" ")}`.toLowerCase().includes(q))) return false;
        return true;
      });

      bodyHtml = `
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">
          <input class="inp" id="revSearchInp" value="${esc(ui.revQuery)}" placeholder="리뷰 검색 (예: 워치, 1단계, 사무실, 종아리, 부모님)" style="max-width:340px;" />
          <label style="display:inline-flex;align-items:center;gap:5px;font-size:12.8px;cursor:pointer;">
            <input type="checkbox" id="revPhotoChk" ${ui.revPhotoOnly ? "checked" : ""} /> 포토 리뷰만
          </label>
          <span style="margin-left:auto;font-size:12.5px;color:var(--n-muted);">검색 결과 <strong>${matched.length}</strong> / ${reviewsData.length}건 (평균 ★4.78)</span>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:12px;">
          ${revTags.map(tag => `
            <button class="n-btn ${ui.revTag === tag ? "n-btn-primary" : ""}" data-rev-tag="${esc(tag)}" style="padding:3px 9px;font-size:12px;">${esc(tag)}</button>
          `).join("")}
        </div>

        <div class="n-table-wrap">
          <table class="n-table">
            <thead>
              <tr>
                <th style="width:68px;">평점</th>
                <th style="width:120px;">작성자 · 날짜</th>
                <th style="width:155px;">분류 태그</th>
                <th>실구매 리뷰 원문</th>
                <th style="width:86px;text-align:center;">인용 복사</th>
              </tr>
            </thead>
            <tbody>
              ${matched.slice(0, 80).map(r => {
                const maskedQuote = `"${maskBrandForQuote(r.text)}" — ${r.author} (${r.date})`;
                return `
                  <tr>
                    <td style="white-space:nowrap;"><strong style="color:#D99000;">★ ${r.rating}</strong> <span style="color:var(--n-muted);font-size:11px;">#${r.no}</span></td>
                    <td style="font-size:12px;color:var(--n-muted);white-space:nowrap;">${esc(r.author)}<br/>${esc(r.date)} ${r.hasPhoto ? "📷" : ""}</td>
                    <td>${(r.tags || []).map(t => `<span class="n-tag" style="margin:1px 2px 1px 0;">${esc(t)}</span>`).join("")}</td>
                    <td style="line-height:1.55;white-space:pre-line;">${esc(r.text)}</td>
                    <td style="text-align:center;">
                      <button class="n-btn" data-copy-quote="${esc(maskedQuote)}" style="padding:3px 8px;font-size:11.5px;">복사</button>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
        ${matched.length > 80 ? `<p style="text-align:center;color:var(--n-muted);font-size:12px;margin-top:10px;">상위 80건을 표시 중입니다. 검색어나 태그로 좁혀보세요.</p>` : ""}
      `;
    } else if (ui.toolSubTab === "compliance") {
      const res = analyzeCompliance(ui.complianceInput);
      const dangerCnt = res.hits.filter(h => h.level === "danger").length;
      const warnCnt = res.hits.filter(h => h.level === "warn").length;

      bodyHtml = `
        <div class="n-callout ${dangerCnt > 0 ? "red" : (warnCnt > 0 ? "yellow" : "green")}">
          <span class="n-callout-ico">${dangerCnt > 0 ? "🚨" : (warnCnt > 0 ? "⚠️" : "✅")}</span>
          <div>
            <strong>심의 검수 결과: 절대 금지(의료기기 오인) ${dangerCnt}건 · 브랜드 표기 주의 ${warnCnt}건</strong><br/>
            코지비트는 의료기기가 아닌 <strong>일반 공산품(무선 저주파 마사지기)</strong>이므로 ‘통증 완화·치료·물리치료·붓기 제거’ 및 ‘무소음·70년’ 표기를 넣기 전 반드시 아래에 붙여넣어 확인하세요.
          </div>
        </div>

        <div class="grid-2">
          <div class="n-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <strong>1. 검수할 카피 · 썸네일 문구 입력</strong>
              <button class="n-btn" id="clearCompBtn" style="padding:2px 8px;font-size:11.5px;">지우기</button>
            </div>
            <textarea class="inp" id="compTextarea" rows="8" placeholder="상세페이지 카피나 광고 문구를 붙여넣으세요...">${esc(ui.complianceInput)}</textarea>
          </div>
          <div class="n-card">
            <strong style="display:block;margin-bottom:6px;">2. 위험 표현 실시간 하이라이트</strong>
            <div style="padding:10px 12px;border:1px solid var(--n-border);border-radius:6px;min-height:168px;background:var(--n-sidebar);line-height:1.65;">
              ${res.html || '<span style="color:var(--n-muted);">문구를 입력하면 금지어(빨강)와 주의어(노랑)가 자동 표시됩니다.</span>'}
            </div>
          </div>
        </div>

        <div class="n-table-wrap">
          <table class="n-table">
            <thead>
              <tr>
                <th style="width:95px;">위험도</th>
                <th style="width:150px;">감지된 단어</th>
                <th>사유 (본사 가이드 & VOC 근거)</th>
                <th>권장 대체 카피</th>
              </tr>
            </thead>
            <tbody>
              ${(res.hits.length ? res.hits : SEED.complianceRules.map(r => ({ ...r, matched: r.pattern.split("|")[0].replace(/\\s\*/g, " ") }))).map(h => `
                <tr>
                  <td><span class="n-tag ${h.level === "danger" ? "red" : "yellow"}">${h.level === "danger" ? "절대 금지" : "표기 주의"}</span></td>
                  <td style="font-weight:700;">${esc(h.matched)}</td>
                  <td style="color:var(--n-muted);">${esc(h.reason)}</td>
                  <td style="font-weight:600;color:var(--n-green);">${esc(h.replace)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    } else {
      bodyHtml = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <span style="font-size:13px;color:var(--n-muted);">기존 코지비트 상세페이지의 6대 핵심 병목과 4주차 V3 A/B 시안 반영 현황입니다.</span>
          <button class="n-btn" id="unlockDiagBtn">${ui.unlocked ? "✅ 직접 수정 가능" : "✏️ 상태 수정"}</button>
        </div>
        <div class="n-table-wrap">
          <table class="n-table">
            <thead>
              <tr>
                <th style="width:125px;">진단 영역</th>
                <th>기존 상세페이지 문제점 (고객 이탈 원인)</th>
                <th>1팀 V3 A/B 해결 액션</th>
                <th style="width:110px;">담당</th>
                <th style="width:95px;">상태</th>
              </tr>
            </thead>
            <tbody>
              ${state.diagnoses.map((d, idx) => `
                <tr>
                  <td><span class="n-tag purple">${esc(d.cat)}</span></td>
                  <td style="font-weight:600;">${esc(d.issue)}</td>
                  <td>${ui.unlocked ? `<input class="inp" data-diag-act="${idx}" value="${esc(d.action)}" />` : esc(d.action)}</td>
                  <td><span class="n-tag">${esc(d.owner)}</span></td>
                  <td>
                    ${ui.unlocked
                      ? `<select class="inp" data-diag-st="${idx}">
                          ${["반영완료", "A/B 검증중", "보완예정"].map(s => `<option value="${s}" ${d.status === s ? "selected" : ""}>${s}</option>`).join("")}
                        </select>`
                      : `<span class="n-tag ${d.status === "반영완료" ? "green" : "yellow"}">${esc(d.status)}</span>`}
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    root.innerHTML = `
      <div class="n-page-header">
        <div class="n-page-header-main">
          <span class="n-page-icon">💬</span>
          <h1 class="n-page-title">실구매 리뷰 261건 · EMS 심의 검수</h1>
          <p class="n-page-desc">네이버 스마트스토어 실구매 리뷰 261건(★4.78) 원문 검색·마스킹 인용 복사와 공산품 EMS 의료기기 오인 금지어 검수 도구입니다.</p>
        </div>
        ${renderFoldAllBtn(["tools_body"])}
      </div>

      <div class="n-db-tabs">
        <button class="n-db-tab ${ui.toolSubTab === "reviews" ? "active" : ""}" data-tool-sub="reviews">💬 실구매 리뷰 261건 검색기</button>
        <button class="n-db-tab ${ui.toolSubTab === "compliance" ? "active" : ""}" data-tool-sub="compliance">🛡️ EMS 심의 · 주의어 실시간 검수</button>
        <button class="n-db-tab ${ui.toolSubTab === "diag" ? "active" : ""}" data-tool-sub="diag">🔍 기존 상세 부족점 진단 요약</button>
      </div>

      <div style="border-bottom:1px solid var(--n-border);padding-bottom:5px;margin-bottom:10px;">
        <button class="n-sec-toggle" data-sec-toggle="tools_body" style="font-size:15px;font-weight:700;">
          <span class="n-caret">${secCaret("tools_body")}</span>
          <span>${ui.toolSubTab === "reviews" ? "리뷰 검색 필터 및 원문 목록" : (ui.toolSubTab === "compliance" ? "실시간 금칙어 하이라이트 및 대체 카피 표" : "6대 핵심 병목 진단 및 해결 액션 표")}</span>
        </button>
      </div>
      <div class="n-sec-body ${isSecCollapsed("tools_body") ? "collapsed" : ""}">
        ${bodyHtml}
      </div>
    `;

    root.querySelectorAll("[data-tool-sub]").forEach(btn => {
      btn.onclick = () => { ui.toolSubTab = btn.dataset.toolSub; render(); };
    });

    if (ui.toolSubTab === "reviews") {
      const inp = document.getElementById("revSearchInp");
      inp.oninput = e => {
        ui.revQuery = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const next = document.getElementById("revSearchInp");
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      };
      document.getElementById("revPhotoChk").onchange = e => {
        ui.revPhotoOnly = e.target.checked;
        render();
      };
      root.querySelectorAll("[data-rev-tag]").forEach(b => {
        b.onclick = () => { ui.revTag = b.dataset.revTag; render(); };
      });
      root.querySelectorAll("[data-copy-quote]").forEach(b => {
        b.onclick = () => window.copyText(b.dataset.copyQuote, "브랜드 마스킹(○○) 리뷰 복사");
      });
    } else if (ui.toolSubTab === "compliance") {
      const ta = document.getElementById("compTextarea");
      ta.oninput = e => {
        ui.complianceInput = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const next = document.getElementById("compTextarea");
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      };
      document.getElementById("clearCompBtn").onclick = () => {
        ui.complianceInput = "";
        render();
      };
    } else {
      const uBtn = document.getElementById("unlockDiagBtn");
      if (uBtn) {
        uBtn.onclick = () => {
          if (!ui.unlocked) requireUnlock(() => render());
          else persistState(false);
        };
      }
      root.querySelectorAll("[data-diag-act]").forEach(inp => {
        inp.onchange = () => {
          const idx = Number(inp.dataset.diagAct);
          state.diagnoses[idx].action = inp.value;
          addLog(`진단 해결 액션 수정: ${state.diagnoses[idx].cat}`);
          persistState(true);
        };
      });
      root.querySelectorAll("[data-diag-st]").forEach(sel => {
        sel.onchange = () => {
          const idx = Number(sel.dataset.diagSt);
          state.diagnoses[idx].status = sel.value;
          addLog(`진단 상태 변경: ${state.diagnoses[idx].cat} → ${sel.value}`);
          persistState(true);
          render();
        };
      });
    }
  }

  // =========================================================================
  // TAB 1.5: WEEKLY PD BRIEFING MENU BOARD (2주차 ~ 8주차)
  // =========================================================================
  function buildPdSlackSummary(wk) {
    const kpiLines = state.kpis.slice(0, 6).map(k => `• ${k.name}: ${wk.label.slice(0, 2)} 목표 [${k[wk.weekKey] || "-"}] / 현재 [${k.current}]`).join("\n");
    const delivLines = (wk.deliverables || []).map((d, i) => `${i + 1}. [${d.badge}] ${d.title}\n   ${d.url.startsWith("#") ? window.location.origin : d.url}`).join("\n");
    const agendaLines = (wk.agendas || []).map(a => `• [${a.done ? "확인완료" : "확인요청"}] ${a.text}${a.reply ? " → " + a.reply : ""}`).join("\n");

    return [
      `[코지비트 1팀 · ${wk.label} (${wk.period}) 보고 메뉴판]`,
      ``,
      `■ 핵심 요약`,
      `• ${wk.headline}`,
      `• ${wk.summary}`,
      ``,
      `■ 핵심 산출물 바로가기`,
      delivLines || "• 등록된 산출물 없음",
      ``,
      `■ 누적 KPI 진행 현황 (노션 기준)`,
      kpiLines,
      ``,
      `■ PD님 · 본사 확인 안건`,
      agendaLines || "• 특이사항 없음",
      ``,
      `🔗 1팀 통합 대시보드: ${window.location.origin}`
    ].join("\n");
  }

  function openEditPdHeaderModal(wkIdx) {
    requireUnlock(() => {
      const wk = state.pdMenus[wkIdx];
      openModal(`
        <div style="width:min(580px, 86vw);">
          <h3 style="margin:0 0 10px;">✏️ ${esc(wk.label)} 브리핑 요약 수정</h3>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <div>
                <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">기간</label>
                <input class="inp" id="pdPeriodInp" value="${esc(wk.period)}" />
              </div>
              <div>
                <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">진행 상태</label>
                <select class="inp" id="pdStatusSel">
                  ${["완료", "진행중", "예정"].map(s => `<option value="${s}" ${wk.status === s ? "selected" : ""}>${s}</option>`).join("")}
                </select>
              </div>
            </div>
            <div>
              <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">한 줄 핵심 결론 (헤드라인)</label>
              <input class="inp" id="pdHeadlineInp" value="${esc(wk.headline)}" />
            </div>
            <div>
              <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">상세 요약 설명</label>
              <textarea class="inp" id="pdSummaryInp" rows="3">${esc(wk.summary)}</textarea>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
            <button class="n-btn" onclick="window.closeHubModal()">취소</button>
            <button class="n-btn n-btn-primary" id="pdSaveHeaderBtn">저장</button>
          </div>
        </div>
      `);
      document.getElementById("pdSaveHeaderBtn").onclick = async () => {
        wk.period = document.getElementById("pdPeriodInp").value.trim();
        wk.status = document.getElementById("pdStatusSel").value;
        wk.headline = document.getElementById("pdHeadlineInp").value.trim();
        wk.summary = document.getElementById("pdSummaryInp").value.trim();
        addLog(`PD님 메뉴판 (${wk.label}) 요약 업데이트`);
        closeModal();
        render();
        await persistState(false);
      };
    });
  }

  function openPdDeliverableModal(wkIdx, delivIdx) {
    requireUnlock(() => {
      const wk = state.pdMenus[wkIdx];
      const isEdit = typeof delivIdx === "number" && wk.deliverables[delivIdx];
      const item = isEdit ? wk.deliverables[delivIdx] : {
        id: "pd_custom_" + Date.now(),
        badge: "핵심 산출물",
        title: "",
        desc: "",
        url: ""
      };
      openModal(`
        <div style="width:min(520px, 86vw);">
          <h3 style="margin:0 0 10px;">${isEdit ? "📂 산출물 카드 수정" : `➕ ${esc(wk.label)} 산출물 카드 추가`}</h3>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div>
              <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">배지 라벨 (예: 공식 배포, 발표자료, 데이터 증빙)</label>
              <input class="inp" id="pddBadge" value="${esc(item.badge)}" />
            </div>
            <div>
              <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">산출물 제목 *</label>
              <input class="inp" id="pddTitle" value="${esc(item.title)}" placeholder="예: 4주차 중간발표 최종 슬라이드" />
            </div>
            <div>
              <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">핵심 포인트 한 줄 설명</label>
              <input class="inp" id="pddDesc" value="${esc(item.desc)}" placeholder="PD님께 강조할 포인트" />
            </div>
            <div>
              <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">연결 링크 URL *</label>
              <input class="inp" id="pddUrl" value="${esc(item.url)}" placeholder="https://... (또는 내부 탭 #tab:ab)" />
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;margin-top:14px;">
            <div>
              ${isEdit ? `<button class="n-btn" id="pddDelBtn" style="color:var(--n-coral);">🗑️ 카드 삭제</button>` : ""}
            </div>
            <div style="display:flex;gap:8px;">
              <button class="n-btn" onclick="window.closeHubModal()">취소</button>
              <button class="n-btn n-btn-primary" id="pddSaveBtn">저장</button>
            </div>
          </div>
        </div>
      `);
      document.getElementById("pddSaveBtn").onclick = async () => {
        const title = document.getElementById("pddTitle").value.trim();
        if (!title) { showToast("산출물 제목을 입력해 주세요"); return; }
        const next = {
          ...item,
          badge: document.getElementById("pddBadge").value.trim() || "산출물",
          title,
          desc: document.getElementById("pddDesc").value.trim(),
          url: document.getElementById("pddUrl").value.trim() || "#tab:home"
        };
        if (isEdit) wk.deliverables[delivIdx] = next;
        else wk.deliverables.push(next);
        addLog(`PD님 메뉴판 (${wk.label}) 산출물 ${isEdit ? "수정" : "추가"}: ${title}`);
        closeModal();
        render();
        await persistState(false);
      };
      const delBtn = document.getElementById("pddDelBtn");
      if (delBtn) {
        delBtn.onclick = async () => {
          wk.deliverables.splice(delivIdx, 1);
          addLog(`PD님 메뉴판 (${wk.label}) 산출물 삭제: ${item.title}`);
          closeModal();
          render();
          await persistState(false);
        };
      }
    });
  }

  function openPdAgendaModal(wkIdx) {
    requireUnlock(() => {
      const wk = state.pdMenus[wkIdx];
      openModal(`
        <div style="width:min(500px, 86vw);">
          <h3 style="margin:0 0 10px;">🙋 ${esc(wk.label)} PD님 · 본사 확인 안건 추가</h3>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div>
              <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">확인/질문 안건 *</label>
              <input class="inp" id="pdaText" placeholder="예: 5주차 스토어 본사 승인 접수 마감 요일 확인" />
            </div>
            <div>
              <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">현재 상태 / 회신 메모 (선택)</label>
              <input class="inp" id="pdaReply" placeholder="예: 미팅 시 구두 확인 예정" />
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
            <button class="n-btn" onclick="window.closeHubModal()">취소</button>
            <button class="n-btn n-btn-primary" id="pdaSaveBtn">추가</button>
          </div>
        </div>
      `);
      document.getElementById("pdaSaveBtn").onclick = async () => {
        const text = document.getElementById("pdaText").value.trim();
        if (!text) { showToast("안건 내용을 입력해 주세요"); return; }
        wk.agendas = wk.agendas || [];
        wk.agendas.push({
          id: "ag_" + Date.now(),
          done: false,
          text,
          reply: document.getElementById("pdaReply").value.trim()
        });
        addLog(`PD님 메뉴판 (${wk.label}) 확인 안건 추가`);
        closeModal();
        render();
        await persistState(false);
      };
    });
  }

  function renderPdTab(root) {
    if (!Array.isArray(state.pdMenus) || !state.pdMenus.length) {
      state.pdMenus = JSON.parse(JSON.stringify(SEED.pdMenus || []));
    }
    let wkIdx = state.pdMenus.findIndex(w => w.weekKey === ui.pdWeek);
    if (wkIdx < 0) { wkIdx = 2; ui.pdWeek = state.pdMenus[wkIdx]?.weekKey || "w4"; }
    const wk = state.pdMenus[wkIdx];

    const statusTagClass = wk.status === "완료" ? "green" : (wk.status === "진행중" ? "red" : "gray");

    root.innerHTML = `
      <div class="n-page-header">
        <div class="n-page-header-main">
          <span class="n-page-icon">📋</span>
          <h1 class="n-page-title">주차별 PD님 · 본사 보고 메뉴판</h1>
          <p class="n-page-desc">매주 PD님 미팅 및 중간·최종 발표 때 여러 창을 띄울 필요 없이, 주차별 핵심 성과·시안·증빙·확인 안건을 한 화면에서 바로 시연하고 공유하는 메뉴판입니다.</p>
        </div>
        ${renderFoldAllBtn(wk.weekKey === "w4" ? ["pd_summary", "pd_deliv", "pd_w4_thumbs", "pd_agenda"] : ["pd_summary", "pd_deliv", "pd_agenda"])}
      </div>

      <div class="n-db-tabs">
        ${state.pdMenus.map(m => `
          <button class="n-db-tab ${ui.pdWeek === m.weekKey ? "active" : ""}" data-pd-week="${esc(m.weekKey)}">
            ${m.weekKey === "w4" ? "⭐ " : ""}${esc(m.label)}
          </button>
        `).join("")}
      </div>

      <div class="n-callout yellow" style="flex-direction:column;gap:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;width:100%;flex-wrap:wrap;gap:8px;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <button class="n-sec-toggle" data-sec-toggle="pd_summary" title="클릭하여 요약 브리핑 접기/펼치기">
              <span class="n-caret">${secCaret("pd_summary")}</span>
              <span class="n-callout-ico">📌</span>
              <span class="n-tag ${statusTagClass}">${esc(wk.status)}</span>
              <strong>${esc(wk.label)} (${esc(wk.period)}) 핵심 요약</strong>
            </button>
          </div>
          <div style="display:flex;gap:6px;flex-shrink:0;">
            <button class="n-btn n-btn-primary" id="copyPdSlackBtn">📋 슬랙 요약 복사</button>
            <button class="n-btn" id="editPdHeaderBtn">✏️ 수정</button>
          </div>
        </div>
        <div class="n-sec-body ${isSecCollapsed("pd_summary") ? "collapsed" : ""}" style="padding-left:22px;">
          <strong style="display:block;font-size:14.5px;margin-bottom:3px;">${esc(wk.headline)}</strong>
          <div style="color:var(--n-muted);font-size:12.8px;">${esc(wk.summary)}</div>
        </div>
      </div>

      <div class="n-h2 ${isSecCollapsed("pd_deliv") ? "is-collapsed" : ""}">
        <button class="n-sec-toggle" data-sec-toggle="pd_deliv" title="클릭하여 접기/펼치기">
          <span class="n-caret">${secCaret("pd_deliv")}</span>
          <span>📂 핵심 산출물 (${(wk.deliverables || []).length}건)</span>
        </button>
        <button class="n-btn n-btn-primary" id="addPdDelivBtn">+ 산출물 추가</button>
      </div>

      <div class="n-sec-body ${isSecCollapsed("pd_deliv") ? "collapsed" : ""}">
      <div class="n-table-wrap">
        <table class="n-table">
          <thead>
            <tr>
              <th style="width:120px;">구분</th>
              <th>산출물 제목</th>
              <th>핵심 내용</th>
              <th style="width:140px;text-align:center;">열기 · 관리</th>
            </tr>
          </thead>
          <tbody>
            ${(wk.deliverables || []).map((d, dIdx) => {
              const isInternal = String(d.url || "").startsWith("#tab:");
              const targetTab = isInternal ? d.url.replace("#tab:", "") : "";
              return `
                <tr>
                  <td><span class="n-tag ${/A안|3:4/.test(d.badge) ? "red" : (/B안|배포/.test(d.badge) ? "blue" : "gray")}">${esc(d.badge)}</span></td>
                  <td style="font-weight:700;">${esc(d.title)}</td>
                  <td style="color:var(--n-muted);font-size:12.3px;">${esc(d.desc)}</td>
                  <td style="text-align:center;white-space:nowrap;">
                    ${isInternal
                      ? `<button class="n-btn" data-jump-tab="${esc(targetTab)}" style="padding:3px 8px;font-size:11.5px;">탭 이동 →</button>`
                      : `<a class="n-btn" href="${esc(d.url)}" target="_blank" rel="noopener" style="padding:3px 8px;font-size:11.5px;">열기 ↗</a>`}
                    <button class="n-btn" data-edit-pdd="${dIdx}" style="padding:3px 7px;font-size:11px;margin-left:3px;">수정</button>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
      </div>

      ${wk.weekKey === "w4" ? `
        <div class="n-h2 ${isSecCollapsed("pd_w4_thumbs") ? "is-collapsed" : ""}">
          <button class="n-sec-toggle" data-sec-toggle="pd_w4_thumbs" title="클릭하여 접기/펼치기">
            <span class="n-caret">${secCaret("pd_w4_thumbs")}</span>
            <span>🖼️ 4주차 광고 썸네일 (선정 2종 · 1080 × 1440px)</span>
          </button>
          <div style="display:flex;gap:6px;">
            <button class="n-btn" data-jump-tab="ab:thumbs">후보 포함 전체 6종 보기 →</button>
            <a class="n-btn" href="https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=1559-71" target="_blank" rel="noopener">피그마 보드 ↗</a>
          </div>
        </div>
        <div class="n-sec-body ${isSecCollapsed("pd_w4_thumbs") ? "collapsed" : ""}">
          <div class="thumb-grid-2">
            ${SEED.thumbnails.filter(t => t.selected).map(t => {
              const dlName = t.matchVariant === "a" ? "A안_장점1_1080x1440.png" : "B안_신뢰2_1080x1440.png";
              const matchedUrl = buildUtmUrl(t.id, t.matchVariant, "meta_ig", false, state.abTests[0]);
              return `
                <div class="thumb-card">
                  <img class="thumb-img-3x4" src="${esc(t.img)}" alt="${esc(t.title)}" onclick="window.zoomImage('${esc(t.img)}', '${esc(t.code)} — ${esc(t.title)}')" />
                  <div class="thumb-card-body">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <span class="n-tag ${t.matchVariant === "a" ? "red" : "blue"}">${esc(t.code)}</span>
                      <span style="font-size:11.5px;color:var(--n-muted);">${esc(t.matchLabel)}</span>
                    </div>
                    <strong style="font-size:13.6px;">${esc(t.title)}</strong>
                    <div style="font-size:12px;color:var(--n-muted);">${esc(t.memo)}</div>
                    <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:auto;padding-top:6px;">
                      <a class="n-btn n-btn-primary" style="font-size:11.8px;padding:4px 8px;" href="${esc(t.img)}" download="${esc(dlName)}">⬇️ PNG 저장</a>
                      <button class="n-btn" style="font-size:11.8px;padding:4px 8px;" onclick="window.copyText('${esc(matchedUrl)}', '${esc(t.code)} 1차 UTM 복사')">1차 UTM 복사</button>
                      <a class="n-btn" style="font-size:11.8px;padding:4px 8px;" href="${esc(t.figmaNodeUrl)}" target="_blank" rel="noopener">피그마 ↗</a>
                    </div>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      ` : ""}

      <div class="n-h2 ${isSecCollapsed("pd_agenda") ? "is-collapsed" : ""}">
        <button class="n-sec-toggle" data-sec-toggle="pd_agenda" title="클릭하여 접기/펼치기">
          <span class="n-caret">${secCaret("pd_agenda")}</span>
          <span>🙋 PD님 · 본사 확인 안건 (${(wk.agendas || []).length}건)</span>
        </button>
        <div style="display:flex;gap:6px;">
          <button class="n-btn" id="unlockPdAgendaBtn">${ui.unlocked ? "✅ 회신 직접 입력 가능" : "✏️ 회신 입력"}</button>
          <button class="n-btn n-btn-primary" id="addPdAgendaBtn">+ 안건 추가</button>
        </div>
      </div>

      <div class="n-sec-body ${isSecCollapsed("pd_agenda") ? "collapsed" : ""}">
      <div class="n-table-wrap" style="margin-bottom:18px;">
        <table class="n-table">
          <thead>
            <tr>
              <th style="width:54px;text-align:center;">완료</th>
              <th>확인 요청 안건</th>
              <th style="width:300px;">PD님 · 본사 회신 메모</th>
            </tr>
          </thead>
          <tbody>
            ${(wk.agendas || []).length ? (wk.agendas || []).map((ag, aIdx) => `
              <tr>
                <td style="text-align:center;">
                  <input type="checkbox" data-pd-ag-chk="${aIdx}" ${ag.done ? "checked" : ""} />
                </td>
                <td style="font-weight:600;text-decoration:${ag.done ? "line-through" : "none"};color:${ag.done ? "var(--n-muted)" : "var(--n-text)"};">${esc(ag.text)}</td>
                <td>
                  ${ui.unlocked
                    ? `<input class="inp" data-pd-ag-reply="${aIdx}" value="${esc(ag.reply || "")}" placeholder="답변 메모..." />`
                    : `<span style="color:var(--n-muted);">${esc(ag.reply || "-")}</span>`}
                </td>
              </tr>
            `).join("") : `<tr><td colspan="3" style="text-align:center;color:var(--n-muted);padding:14px;">등록된 확인 안건이 없습니다.</td></tr>`}
          </tbody>
        </table>
      </div>
      </div>

      <details class="n-toggle">
        <summary>📊 ${esc(wk.label)} 누적 KPI 목표 vs 현재 달성치 표 펼치기 (홈 탭 자동 연동)</summary>
        <div class="n-toggle-body">
          <div class="n-table-wrap">
            <table class="n-table">
              <thead>
                <tr>
                  <th style="width:85px;">구분</th>
                  <th>지표명</th>
                  <th>${esc(wk.label)} 목표</th>
                  <th>8주 최종 목표</th>
                  <th>현재 달성치</th>
                  <th style="width:85px;">달성률</th>
                </tr>
              </thead>
              <tbody>
                ${state.kpis.map(k => `
                  <tr>
                    <td><span class="n-tag ${k.type === "기본" ? "blue" : "purple"}">${esc(k.type)}</span></td>
                    <td style="font-weight:700;">${esc(k.name)}</td>
                    <td class="wk-cur">${esc(k[wk.weekKey] || "-")}</td>
                    <td style="color:var(--n-muted);">${esc(k.finalGoal)}</td>
                    <td style="font-weight:700;color:var(--n-blue);">${esc(k.current)}</td>
                    <td><span class="n-tag ${Number(k.progress) >= 100 ? "green" : "gray"}">${Number(k.progress) || 0}%</span></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </details>
    `;

    root.querySelectorAll("[data-pd-week]").forEach(btn => {
      btn.onclick = () => { ui.pdWeek = btn.dataset.pdWeek; render(); };
    });
    document.getElementById("copyPdSlackBtn").onclick = () => {
      window.copyText(buildPdSlackSummary(wk), `${wk.label} PD님 보고 요약본 복사`);
    };
    document.getElementById("editPdHeaderBtn").onclick = () => openEditPdHeaderModal(wkIdx);
    document.getElementById("addPdDelivBtn").onclick = () => openPdDeliverableModal(wkIdx, null);
    root.querySelectorAll("[data-edit-pdd]").forEach(btn => {
      btn.onclick = () => openPdDeliverableModal(wkIdx, Number(btn.dataset.editPdd));
    });
    root.querySelectorAll("[data-jump-tab]").forEach(btn => {
      btn.onclick = () => {
        const raw = btn.dataset.jumpTab || "home";
        const [t, sub] = raw.split(":");
        ui.tab = t;
        if (t === "ab" && sub) ui.abSubTab = sub;
        window.scrollTo({ top: 0, behavior: "smooth" });
        render();
      };
    });
    document.getElementById("unlockPdAgendaBtn").onclick = () => {
      if (!ui.unlocked) requireUnlock(() => render());
      else persistState(false);
    };
    document.getElementById("addPdAgendaBtn").onclick = () => openPdAgendaModal(wkIdx);
    root.querySelectorAll("[data-pd-ag-chk]").forEach(chk => {
      chk.onchange = () => {
        if (!ui.unlocked) {
          chk.checked = !chk.checked;
          requireUnlock(() => {});
          return;
        }
        const aIdx = Number(chk.dataset.pdAgChk);
        wk.agendas[aIdx].done = chk.checked;
        addLog(`PD님 확인 안건 완료 체크 (${wk.label})`);
        persistState(true);
        render();
      };
    });
    root.querySelectorAll("[data-pd-ag-reply]").forEach(inp => {
      inp.onchange = () => {
        const aIdx = Number(inp.dataset.pdAgReply);
        wk.agendas[aIdx].reply = inp.value;
        addLog(`PD님 안건 회신 메모 기록 (${wk.label})`);
        persistState(true);
      };
    });
  }

  function renderEditorTab(root) {
    const v = ui.editorVariant === "b" ? "b" : "a";
    root.innerHTML = `
      <div class="n-page-header" style="margin-bottom:12px;">
        <div class="n-page-header-main">
          <span class="n-page-icon">✏️</span>
          <h1 class="n-page-title">중계페이지 공동 에디터 (A안 · B안)</h1>
          <p class="n-page-desc">GitHub · 버셀 로그인 없이 1팀원 누구나 대시보드 안에서 바로 글자 · 사진 · 구매 링크를 고치거나 새 HTML을 올려 실제 주소(<code>/a</code>, <code>/b</code>)에 즉시 반영할 수 있습니다.</p>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <a class="n-btn n-btn-primary" href="https://cozybeat-v3-ab.vercel.app/edit?v=${v}" target="_blank" rel="noopener">↗ 전체 화면 새 창으로 열기</a>
          <a class="n-btn" href="https://cozybeat-v3-ab.vercel.app/a?utm_source=team_test&debug=1" target="_blank" rel="noopener">🅰️ A안 확인 ↗</a>
          <a class="n-btn" href="https://cozybeat-v3-ab.vercel.app/b?utm_source=team_test&debug=1" target="_blank" rel="noopener">🅱️ B안 확인 ↗</a>
        </div>
      </div>

      <div style="border:1px solid var(--n-border);border-radius:10px;overflow:hidden;background:#fff;height:82vh;">
        <iframe src="https://cozybeat-v3-ab.vercel.app/edit?v=${v}" title="중계페이지 공동 에디터" style="width:100%;height:100%;border:0;"></iframe>
      </div>
    `;
  }

  // Main Render Dispatcher
  function render() {
    applySidebarUI();
    updateNavUI();
    updateLockBtn();
    updateNotionBtn();
    updateSlackBtn();
    const root = document.getElementById("viewRoot");
    if (!root) return;
    if (ui.tab === "home") renderHome(root);
    else if (ui.tab === "pd") renderPdTab(root);
    else if (ui.tab === "ab") renderAbTab(root);
    else if (ui.tab === "editor") renderEditorTab(root);
    else renderToolsTab(root);
    bindSectionCollapseEvents(root);
  }

  async function init() {
    renderActorGrid();
    applySidebarUI();

    const sbClose = document.getElementById("sidebarCloseBtn");
    const sbOpen = document.getElementById("sidebarOpenBtn");
    if (sbClose) {
      sbClose.onclick = () => {
        ui.sidebarClosed = true;
        localStorage.setItem("t1_sidebar_closed", "1");
        applySidebarUI();
      };
    }
    if (sbOpen) {
      sbOpen.onclick = () => {
        ui.sidebarClosed = false;
        localStorage.setItem("t1_sidebar_closed", "0");
        applySidebarUI();
      };
    }
    document.querySelectorAll("[data-nav-group]").forEach(btn => {
      btn.onclick = () => {
        const g = btn.dataset.navGroup;
        ui.navGroups[g] = !ui.navGroups[g];
        try { localStorage.setItem("t1_nav_groups_v1", JSON.stringify(ui.navGroups)); } catch {}
        applySidebarUI();
      };
    });

    // Global Topbar & Sidebar Listeners
    document.querySelectorAll(".n-nav-item[data-tab]").forEach(btn => {
      btn.onclick = () => {
        ui.tab = btn.dataset.tab;
        window.scrollTo({ top: 0, behavior: "smooth" });
        render();
        if (ui.tab === "ab") loadLiveAnalytics(false);
      };
    });

    document.getElementById("lockBtn").onclick = () => {
      if (ui.unlocked) {
        ui.unlocked = false;
        sessionStorage.removeItem("t1_unlocked");
        updateLockBtn();
        render();
        showToast("🔒 읽기 전용 모드로 잠겼습니다");
      } else {
        requireUnlock(() => {});
      }
    };

    document.getElementById("saveAllBtn").onclick = () => {
      requireUnlock(() => persistState(false));
    };

    document.getElementById("refreshCloudBtn").onclick = () => {
      loadRemoteState(true);
      syncWithSlack(true);
    };

    document.getElementById("notionSyncBtn").onclick = openNotionConnectModal;
    const slkBtn = document.getElementById("slackSyncBtn");
    if (slkBtn) slkBtn.onclick = openSlackConnectModal;
    const vwBtn = document.getElementById("viewsStatBtn");
    if (vwBtn) vwBtn.onclick = openViewsAnalyticsModal;

    // Auto-pull latest teammate edits when returning to browser tab
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && Date.now() - ui.lastPullMs > 20000) {
        const activeTag = (document.activeElement && document.activeElement.tagName) || "";
        if (activeTag !== "INPUT" && activeTag !== "TEXTAREA") {
          loadRemoteState(false);
        }
      }
    });

    // Load static seeds
    const [notionRes, revRes] = await Promise.all([
      fetch("./notion_clean.json").then(r => r.ok ? r.json() : { tasks: [], docs: [] }).catch(() => ({ tasks: [], docs: [] })),
      fetch("./reviews.json").then(r => r.ok ? r.json() : []).catch(() => [])
    ]);
    notionSeed = notionRes || { tasks: [], docs: [] };
    reviewsData = Array.isArray(revRes) ? revRes : [];

    state.tasks = mergeTasks(notionSeed.tasks, []);
    state.docs = mergeDocs([...(SEED.officialDocs || []), ...(notionSeed.docs || [])], []);

    // Load local backup first for instant render
    try {
      const cached = localStorage.getItem(LOCAL_KEY);
      if (cached) applyIncomingState(JSON.parse(cached));
    } catch {}

    render();

    // Pull shared cloud state (source of truth across all teammates!)
    await loadRemoteState(false);

    // Pull live GA4 / A/B funnel events & record dashboard view
    loadLiveAnalytics(false);
    trackAndLoadViews();

    // Check optional live Notion & Slack connections silently, and auto-poll Slack notices every 5m
    syncWithNotion(true);
    syncWithSlack(true);
    setInterval(() => {
      if (document.visibilityState === "visible") syncWithSlack(true);
    }, 5 * 60 * 1000);
  }

  function getOrCreateHubVid() {
    try {
      let v = localStorage.getItem("t1_hub_vid");
      if (!v) {
        v = "v_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        localStorage.setItem("t1_hub_vid", v);
      }
      return v;
    } catch {
      return "";
    }
  }

  function updateViewsBadge() {
    const el = document.getElementById("viewsCountBadge");
    if (!el || !ui.viewsStats) return;
    el.textContent = `총 ${Number(ui.viewsStats.totalViews) || 0}회`;
  }

  async function trackAndLoadViews() {
    try {
      const now = Date.now();
      const lastHit = Number(sessionStorage.getItem("t1_view_hit_ts") || 0);
      const shouldHit = !lastHit || (now - lastHit > 30 * 60 * 1000);
      const explicitActor = localStorage.getItem("t1_actor") || "";
      const vid = getOrCreateHubVid();
      const res = shouldHit
        ? await fetch("/api/views", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ actor: explicitActor, vid, hit: true })
          })
        : await fetch("/api/views");
      if (res.ok) {
        ui.viewsStats = await res.json();
        if (shouldHit) sessionStorage.setItem("t1_view_hit_ts", String(now));
        updateViewsBadge();
      }
    } catch {}
  }

  async function pingViewActor(actorName) {
    if (!actorName) return;
    try {
      const res = await fetch("/api/views", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actor: actorName, vid: getOrCreateHubVid(), hit: false })
      });
      if (res.ok) {
        ui.viewsStats = await res.json();
        updateViewsBadge();
      }
    } catch {}
  }

  async function openViewsAnalyticsModal() {
    try {
      const r = await fetch("/api/views");
      if (r.ok) {
        ui.viewsStats = await r.json();
        updateViewsBadge();
      }
    } catch {}
    const st = ui.viewsStats || { startedAt: "2027-01-01", totalViews: 0, uniqueDevices: 0, byDate: {}, byActor: {} };
    const dates = Object.keys(st.byDate || {}).sort();
    const maxDay = Math.max(1, ...dates.map(d => Number(st.byDate[d]) || 0));
    const barsHtml = dates.length
      ? dates.slice(-14).map(d => {
          const cnt = Number(st.byDate[d]) || 0;
          const h = Math.max(8, Math.round((cnt / maxDay) * 86));
          return `<div style="flex:1;min-width:34px;display:flex;flex-direction:column;align-items:center;gap:4px;">
            <span style="font-size:11px;font-weight:600;color:var(--n-ink);">${cnt}</span>
            <div style="width:20px;height:${h}px;background:#2383e2;border-radius:4px 4px 0 0;opacity:0.88;"></div>
            <span style="font-size:10.5px;color:var(--n-muted);">${esc(d.slice(5))}</span>
          </div>`;
        }).join("")
      : `<div style="font-size:12.5px;color:var(--n-muted);padding:18px 0;">오늘(2027-01-01)부터 일별 조회 기록이 쌓입니다.</div>`;

    const actors = Object.entries(st.byActor || {}).sort((a, b) => String(b[1]?.lastAt || "").localeCompare(String(a[1]?.lastAt || "")));
    const actorRows = actors.length
      ? actors.map(([name, info]) => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 4px;border-bottom:1px solid var(--n-border);font-size:13px;">
            <div style="display:flex;align-items:center;gap:8px;">
              <span style="width:24px;height:24px;border-radius:50%;background:var(--n-hover);display:inline-flex;align-items:center;justify-content:center;font-size:11.5px;font-weight:700;">${esc(name.slice(0, 1))}</span>
              <strong>${esc(name)}</strong>
              <span style="font-size:12px;color:var(--n-muted);">${Number(info?.count) || 0}회</span>
            </div>
            <span style="font-size:12px;color:var(--n-muted);">${esc(formatKstTime(info?.lastAt) || "-")}</span>
          </div>
        `).join("")
      : `<div style="font-size:12.5px;color:var(--n-muted);padding:10px 0;">아직 집계된 조회 기록이 없습니다.</div>`;

    openModal(`
      <div style="width:min(480px, 88vw);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <h3 style="margin:0;">👁️ 대시보드 조회수 (총 ${Number(st.totalViews) || 0}회)</h3>
          <button class="n-btn" onclick="window.closeHubModal()">닫기 ✕</button>
        </div>
        <p style="margin:0 0 12px;font-size:12.3px;color:var(--n-muted);">
          ${esc(st.startedAt || "2027-01-01")}부터 로그인한 1팀원 접속만 집계합니다 (30분 내 새로고침 중복 제외 · 접속 기기 ${Number(st.uniqueDevices) || 0}대).
        </p>
        <div style="background:var(--n-bg-sub,#f7f7f5);border:1px solid var(--n-border);border-radius:8px;padding:14px 12px;margin-bottom:14px;">
          <div style="font-size:12px;font-weight:600;color:var(--n-muted);margin-bottom:10px;">일별 조회 추이 (최근 14일)</div>
          <div style="display:flex;align-items:flex-end;gap:6px;min-height:110px;overflow-x:auto;">${barsHtml}</div>
        </div>
        <div>
          <div style="font-size:12.5px;font-weight:700;margin-bottom:6px;">조회한 사람 (좌측 하단 내 이름 선택 기준)</div>
          ${actorRows}
        </div>
      </div>
    `);
  }

  init();
})();
