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
    notionError: ""
  };

  let state = {
    notice: SEED.defaultNotice,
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
      state.abTests = incoming.abTests;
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
      tools: "⚡ 코지비트 1팀 / 💬 리뷰 261건 · 심의 검수"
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

    const noticeLines = (state.notice || SEED.defaultNotice).split("\n").filter(Boolean);

    root.innerHTML = `
      <div class="n-page-header">
        <span class="n-page-icon">⚡</span>
        <h1 class="n-page-title">코지비트 1팀 통합 대시보드</h1>
        <p class="n-page-desc">복정제형 · 필메프 5기 · 좌측에서 본인 이름을 고르고 우측 상단 <strong>잠금 해제(0129)</strong>를 누르면 팀원 누구나 수정·저장할 수 있습니다.</p>
      </div>

      <div class="n-callout yellow" style="justify-content:space-between;align-items:flex-start;">
        <div style="display:flex;gap:11px;align-items:flex-start;">
          <span class="n-callout-ico">📌</span>
          <div>
            <strong style="display:block;margin-bottom:4px;">이번 주 1팀 핵심 공지 (4주차 · 1차 A/B 테스트 & 12/31 중간발표)</strong>
            ${noticeLines.map(line => `<div style="margin-bottom:2px;">${esc(line)}</div>`).join("")}
          </div>
        </div>
        <button class="n-btn" id="editNoticeBtn" style="flex-shrink:0;">✏️ 공지 수정</button>
      </div>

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

      <div class="n-h2">
        <span>📊 누적 KPI 달성 현황 (노션 2~8주차 마스터 기준)</span>
        <button class="n-btn" id="unlockKpiBtn">${ui.unlocked ? "✅ 표 안의 실측값·달성률 직접 수정 가능" : "✏️ KPI 수치 수정 (0129)"}</button>
      </div>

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

      <div class="n-h2">
        <span>📅 1팀 공동 일정 · 할 일 달력 (${state.tasks.length}건)</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="n-btn n-btn-primary" id="addTaskBtn">+ 일정 추가</button>
        </div>
      </div>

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

      <div class="n-h2">
        <span>🗂️ 자료조사 · 회의록 아카이브 (${filteredDocs.length}건)</span>
        <div style="display:flex;gap:6px;align-items:center;">
          <input class="inp" id="docSearchInp" value="${esc(ui.docQuery)}" placeholder="자료 제목·키워드 검색" style="width:190px;padding:4px 8px;font-size:12.5px;" />
          <button class="n-btn n-btn-primary" id="addDocBtn">+ 자료 추가</button>
        </div>
      </div>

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

  function renderGa4ScoreboardHtml() {
    const d = ui.ga4Data;
    if (!d) {
      return `
        <div class="ga4-board">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>📊 실시간 GA4 · A/B 퍼널 분석 전광판 (${esc(SEED.ga4Id)})</strong>
            <span style="font-size:12px;color:var(--n-muted);">데이터 불러오는 중...</span>
          </div>
        </div>
      `;
    }

    const hasCustomer = (d.customer?.totalSessions || 0) > 0;
    const effectiveScope = ui.ga4Scope === "auto" ? (hasCustomer ? "customer" : "all") : ui.ga4Scope;
    const sum = effectiveScope === "customer" ? d.customer : d.all;
    const A = sum?.A || { sessions: 0, bounce10sRate: 0, scroll40Rate: 0, ctaRate: 0, ctaTotalClicks: 0, ctaUniqueSessions: 0, avgStaySec: 0, scrollLadder: [], ctaBreakdown: [] };
    const B = sum?.B || { sessions: 0, bounce10sRate: 0, scroll40Rate: 0, ctaRate: 0, ctaTotalClicks: 0, ctaUniqueSessions: 0, avgStaySec: 0, scrollLadder: [], ctaBreakdown: [] };

    let winnerText = "아직 방문 데이터를 수집 중입니다 (A안 또는 B안을 열면 즉시 실시간 반영됩니다)";
    if (A.sessions + B.sessions > 0) {
      if (A.ctaRate > B.ctaRate) {
        winnerText = `🏆 현재 구매 CTA 전환율 우세: A안(제품 장점 ${A.ctaRate}%) > B안(80년 신뢰 ${B.ctaRate}%)`;
      } else if (B.ctaRate > A.ctaRate) {
        winnerText = `🏆 현재 구매 CTA 전환율 우세: B안(80년 신뢰 ${B.ctaRate}%) > A안(제품 장점 ${A.ctaRate}%)`;
      } else if (A.scroll40Rate !== B.scroll40Rate) {
        winnerText = A.scroll40Rate > B.scroll40Rate
          ? `📌 구매 클릭률 동률 · 40% 스크롤 도달률 우세: A안(${A.scroll40Rate}%) > B안(${B.scroll40Rate}%)`
          : `📌 구매 클릭률 동률 · 40% 스크롤 도달률 우세: B안(${B.scroll40Rate}%) > A안(${A.scroll40Rate}%)`;
      } else {
        winnerText = `⚖️ 현재 A안(${A.sessions}세션) · B안(${B.sessions}세션) 동률 진행 중`;
      }
    }

    const ctaRows = (A.ctaBreakdown || []).map((item, i) => {
      const bClicks = (B.ctaBreakdown && B.ctaBreakdown[i]) ? B.ctaBreakdown[i].clicks : 0;
      return { id: item.id, label: item.label, aClicks: item.clicks, bClicks, total: item.clicks + bClicks };
    });
    const maxCtaTotal = Math.max(1, ...ctaRows.map(r => r.total));

    const milestones = [25, 40, 50, 70, 80, 100];

    return `
      <div class="ga4-board">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <div>
            <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
              <strong style="font-size:16px;">📊 실시간 GA4 · A/B 퍼널 분석 전광판</strong>
              <span class="n-tag green">LIVE · ${esc(SEED.ga4Id)}</span>
              ${ui.ga4LastFetched ? `<span style="font-size:11.5px;color:var(--n-muted);">갱신 ${esc(ui.ga4LastFetched)}</span>` : ""}
            </div>
            <div style="font-size:12.2px;color:var(--n-muted);margin-top:2px;">
              중계페이지(/a, /b)에서 발생하는 GA4 이벤트가 지연 없이 대시보드로 동시 집계됩니다 (총 이벤트 ${d.counts?.all || 0}건 · 실제 고객 ${d.counts?.customer || 0}건 / 팀 테스트 ${d.counts?.teamTest || 0}건)
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="n-btn ${effectiveScope === "customer" ? "n-btn-primary" : ""}" id="ga4ScopeCustomerBtn">👤 실제 고객만 (${d.customer?.totalSessions || 0})</button>
            <button class="n-btn ${effectiveScope === "all" ? "n-btn-primary" : ""}" id="ga4ScopeAllBtn">🧪 팀 테스트 포함 (${d.all?.totalSessions || 0})</button>
            <button class="n-btn" id="ga4RefreshBtn">${ui.ga4Loading ? "⏳ 갱신 중..." : "🔄 새로고침"}</button>
          </div>
        </div>

        ${(!hasCustomer && (d.all?.totalSessions || 0) > 0 && ui.ga4Scope === "auto") ? `
          <div class="n-callout yellow" style="padding:8px 12px;margin-bottom:10px;font-size:12.2px;">
            <span class="n-callout-ico">🧪</span>
            <div>아직 외부 광고 유입 전이라 <strong>팀원 테스트(team_test) 데이터</strong>를 포함해 보여드리고 있습니다. 실제 고객이 유입되면 자동으로 ‘실제 고객만’ 모드로 전환됩니다!</div>
          </div>
        ` : ""}

        <div class="n-callout ${A.sessions + B.sessions > 0 ? "green" : "gray"}" style="padding:9px 13px;margin-bottom:12px;justify-content:space-between;align-items:center;flex-wrap:wrap;">
          <strong>${esc(winnerText)}</strong>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="n-btn" id="ga4ApplyToKpiBtn" style="font-size:11.8px;padding:3px 9px;">📥 현재 수치를 KPI·A/B 기록표에 반영</button>
            <button class="n-btn" id="ga4ClearTestBtn" style="font-size:11.8px;padding:3px 9px;color:var(--n-coral);">🧹 팀 테스트 기록만 초기화</button>
          </div>
        </div>

        <div class="grid-2" style="margin-bottom:12px;">
          <div class="n-card" style="margin-bottom:0;border-color:#F4C4BE;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="n-tag red">A안 · 제품 장점 강조 (/a)</span>
              <span style="font-size:11.8px;color:var(--n-muted);">평균 체류 ${A.avgStaySec}초 · 영상클릭 ${A.videoClicks || 0}</span>
            </div>
            <div class="ga4-metric-grid">
              <div class="ga4-mcard">
                <small>순 방문 세션</small>
                <b>${A.sessions}명</b>
                <span style="font-size:11px;color:var(--n-muted);">기기 ${A.uniqueVisitors || 0}대</span>
              </div>
              <div class="ga4-mcard">
                <small>10초 이탈률 (≤55%)</small>
                <b style="color:${A.sessions && A.bounce10sRate <= 55 ? "var(--n-green)" : "var(--n-coral)"};">${A.bounce10sRate}%</b>
                <span class="n-tag ${A.sessions && A.bounce10sRate <= 55 ? "green" : "gray"}">${A.sessions ? (A.bounce10sRate <= 55 ? "목표달성" : "체류 " + A.stay10sRate + "%") : "대기"}</span>
              </div>
              <div class="ga4-mcard">
                <small>40% 스크롤 (≥40%)</small>
                <b style="color:${A.scroll40Rate >= 40 ? "var(--n-green)" : "var(--n-text)"};">${A.scroll40Rate}%</b>
                <span class="n-tag ${A.scroll40Rate >= 40 ? "green" : "gray"}">${A.scroll40Count || 0}세션 도달</span>
              </div>
              <div class="ga4-mcard">
                <small>구매 CTA (≥18%)</small>
                <b style="color:${A.ctaRate >= 18 ? "var(--n-green)" : "var(--n-blue)"};">${A.ctaRate}%</b>
                <span class="n-tag ${A.ctaRate >= 18 ? "green" : "blue"}">순 ${A.ctaUniqueSessions}명 · 총 ${A.ctaTotalClicks}클릭</span>
              </div>
            </div>
          </div>

          <div class="n-card" style="margin-bottom:0;border-color:#BBD8F8;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="n-tag blue">B안 · 80년 코지마 신뢰 (/b)</span>
              <span style="font-size:11.8px;color:var(--n-muted);">평균 체류 ${B.avgStaySec}초 · 영상클릭 ${B.videoClicks || 0}</span>
            </div>
            <div class="ga4-metric-grid">
              <div class="ga4-mcard">
                <small>순 방문 세션</small>
                <b>${B.sessions}명</b>
                <span style="font-size:11px;color:var(--n-muted);">기기 ${B.uniqueVisitors || 0}대</span>
              </div>
              <div class="ga4-mcard">
                <small>10초 이탈률 (≤55%)</small>
                <b style="color:${B.sessions && B.bounce10sRate <= 55 ? "var(--n-green)" : "var(--n-coral)"};">${B.bounce10sRate}%</b>
                <span class="n-tag ${B.sessions && B.bounce10sRate <= 55 ? "green" : "gray"}">${B.sessions ? (B.bounce10sRate <= 55 ? "목표달성" : "체류 " + B.stay10sRate + "%") : "대기"}</span>
              </div>
              <div class="ga4-mcard">
                <small>40% 스크롤 (≥40%)</small>
                <b style="color:${B.scroll40Rate >= 40 ? "var(--n-green)" : "var(--n-text)"};">${B.scroll40Rate}%</b>
                <span class="n-tag ${B.scroll40Rate >= 40 ? "green" : "gray"}">${B.scroll40Count || 0}세션 도달</span>
              </div>
              <div class="ga4-mcard">
                <small>구매 CTA (≥18%)</small>
                <b style="color:${B.ctaRate >= 18 ? "var(--n-green)" : "var(--n-blue)"};">${B.ctaRate}%</b>
                <span class="n-tag ${B.ctaRate >= 18 ? "green" : "blue"}">순 ${B.ctaUniqueSessions}명 · 총 ${B.ctaTotalClicks}클릭</span>
              </div>
            </div>
          </div>
        </div>

        <div class="grid-2" style="margin-bottom:10px;">
          <div class="n-card" style="margin-bottom:0;">
            <strong style="display:block;margin-bottom:8px;font-size:13.4px;">📉 스크롤 깊이 퍼널 비교 (<span style="color:var(--n-coral);">■ A안</span> vs <span style="color:var(--n-blue);">■ B안</span>)</strong>
            ${milestones.map(m => {
              const aRate = (A.scrollLadder?.find(x => x.milestone === m)?.rate) || 0;
              const bRate = (B.scrollLadder?.find(x => x.milestone === m)?.rate) || 0;
              return `
                <div class="funnel-row" style="${m === 40 ? "background:#FFFDF2;font-weight:700;" : ""}">
                  <span>${m}% ${m === 40 ? "📍" : ""}</span>
                  <div class="fbar-track"><div class="fbar-a" style="width:${Math.min(100, aRate)}%"></div></div>
                  <span style="text-align:right;color:var(--n-coral);">${aRate}%</span>
                  <div class="fbar-track"><div class="fbar-b" style="width:${Math.min(100, bRate)}%"></div></div>
                  <span style="text-align:right;color:var(--n-blue);">${bRate}%</span>
                </div>
              `;
            }).join("")}
          </div>

          <div class="n-card" style="margin-bottom:0;">
            <strong style="display:block;margin-bottom:8px;font-size:13.4px;">🛒 상세 내 7개 구매 버튼(CTA) 위치별 클릭 비교</strong>
            ${ctaRows.map(r => `
              <div style="display:grid;grid-template-columns:1.5fr 52px 52px 1fr;align-items:center;gap:6px;padding:4px 0;border-bottom:1px solid var(--n-border);font-size:11.8px;">
                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${esc(r.label)}">${esc(r.label)}</span>
                <span style="text-align:right;color:var(--n-coral);font-weight:600;">A: ${r.aClicks}</span>
                <span style="text-align:right;color:var(--n-blue);font-weight:600;">B: ${r.bClicks}</span>
                <div class="fbar-track"><div class="n-bar-fill done" style="width:${Math.round((r.total / maxCtaTotal) * 100)}%"></div></div>
              </div>
            `).join("")}
          </div>
        </div>

        <details class="n-toggle" style="margin-bottom:8px;">
          <summary>🎯 유입 썸네일별(utm_content) · 실시간 이벤트 로그 & 구글 공식 차트(Looker Studio) 연결</summary>
          <div class="n-toggle-body">
            <strong style="display:block;margin-bottom:6px;font-size:13px;">1) 유입 썸네일 / 채널별 전환 성적표</strong>
            <div class="n-table-wrap" style="margin-bottom:14px;">
              <table class="n-table">
                <thead>
                  <tr>
                    <th>시안</th>
                    <th>유입 썸네일 (utm_content)</th>
                    <th>매체 (utm_source)</th>
                    <th>방문 세션</th>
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
                      <td><strong>${u.sessions}</strong></td>
                      <td>${u.bounce10sRate}%</td>
                      <td>${u.scroll40Rate}%</td>
                      <td style="font-weight:700;color:var(--n-green);">${u.ctaRate}% (${u.ctaCount}명)</td>
                    </tr>
                  `).join("") || `<tr><td colspan="7" style="text-align:center;color:var(--n-muted);">아직 집계된 유입 세션이 없습니다.</td></tr>`}
                </tbody>
              </table>
            </div>

            <strong style="display:block;margin-bottom:6px;font-size:13px;">2) 최근 실시간 수신 이벤트 (최신 12건)</strong>
            <div style="max-height:150px;overflow:auto;border:1px solid var(--n-border);border-radius:6px;padding:6px 10px;background:var(--n-sidebar);font-size:11.8px;margin-bottom:14px;">
              ${(d.recent || []).slice(0, 12).map(ev => {
                const v = String(ev.ab_variant || "").startsWith("B") ? "B안" : "A안";
                const detail = ev.cta_id || ev.section_name || (ev.percent_scrolled ? ev.percent_scrolled + "% 스크롤" : "");
                return `<div style="padding:3px 0;border-bottom:1px solid var(--n-border);display:flex;gap:8px;flex-wrap:wrap;">
                  <span style="color:var(--n-muted);">${esc(formatKstTime(ev.ts))}</span>
                  <span class="n-tag ${v === "A안" ? "red" : "blue"}">${v}</span>
                  <span class="n-tag">${esc(ev.utm_source || "direct")}</span>
                  <strong>${esc(ev.event)}</strong>
                  <span style="color:var(--n-muted);">${esc(detail)}</span>
                </div>`;
              }).join("") || `<div style="color:var(--n-muted);padding:8px 0;">수신된 이벤트가 없습니다.</div>`}
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
              <strong style="font-size:13px;">3) 구글 공식 GA4 리포트 (Looker Studio 임베드 연결)</strong>
              <a class="n-btn" href="https://analytics.google.com/" target="_blank" rel="noopener" style="font-size:11.8px;padding:3px 9px;">📊 구글 GA4 공식 대시보드 새 창 열기 ↗</a>
            </div>
            <div style="display:flex;gap:8px;margin-bottom:10px;">
              <input class="inp" id="lookerUrlInp" value="${esc(state.lookerEmbedUrl || "")}" placeholder="루커 스튜디오 임베드 URL (https://lookerstudio.google.com/embed/reporting/...) 붙여넣기" />
              <button class="n-btn n-btn-primary" id="saveLookerUrlBtn">연결 저장</button>
            </div>
            ${state.lookerEmbedUrl ? `
              <div style="border:1px solid var(--n-border);border-radius:8px;overflow:hidden;height:520px;background:#fff;">
                <iframe src="${esc(state.lookerEmbedUrl)}" style="width:100%;height:100%;border:0;" allowfullscreen loading="lazy"></iframe>
              </div>
            ` : `<div style="font-size:12px;color:var(--n-muted);">💡 구글 루커 스튜디오( 무료 )에서 1팀 GA4 속성을 연결한 뒤 ‘보고서 삽입 URL’을 위 칸에 저장하면 구글 공식 차트도 이곳에 상시 표시됩니다.</div>`}
          </div>
        </details>
      </div>
    `;
  }

  function bindGa4ScoreboardEvents() {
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
          const hasCust = (d.customer?.totalSessions || 0) > 0;
          const sum = (ui.ga4Scope === "customer" || (ui.ga4Scope === "auto" && hasCust)) ? d.customer : d.all;
          const A = sum.A;
          const B = sum.B;
          if (A.sessions + B.sessions === 0) { showToast("반영할 방문 세션이 아직 0건입니다"); return; }

          if (state.abTests[0]) {
            state.abTests[0].bounce10s = `A ${A.bounce10sRate}% / B ${B.bounce10sRate}%`;
            state.abTests[0].scroll40 = `A ${A.scroll40Rate}% / B ${B.scroll40Rate}%`;
            state.abTests[0].ctaRate = `A ${A.ctaRate}% / B ${B.ctaRate}%`;
          }
          const kBounce = state.kpis.find(k => k.id === "kpi_bounce");
          const kScroll = state.kpis.find(k => k.id === "kpi_scroll");
          const kCta = state.kpis.find(k => k.id === "kpi_cta");
          if (kBounce) kBounce.current = `A ${A.bounce10sRate}% · B ${B.bounce10sRate}%`;
          if (kScroll) kScroll.current = `A ${A.scroll40Rate}% · B ${B.scroll40Rate}%`;
          if (kCta) kCta.current = `A ${A.ctaRate}% · B ${B.ctaRate}%`;

          addLog(`실시간 GA4 분석 수치를 1차 A/B 기록표 및 누적 KPI 표에 반영`);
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
              body: JSON.stringify({ action: "reset_team_test" })
            });
            if (r.ok) {
              showToast("🧹 팀원 테스트(team_test) 데이터만 깔끔하게 비웠습니다");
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

  function buildUtmUrl(thumbId, variantOverride, source, isTeamTest) {
    const thumb = SEED.thumbnails.find(t => t.id === thumbId);
    const v = variantOverride || (thumb ? thumb.matchVariant : "a");
    const base = `${SEED.abBaseUrl}/${v}`;
    if (isTeamTest) {
      return `${base}?utm_source=team_test&utm_medium=internal_qa&utm_campaign=${encodeURIComponent(ui.utmCampaign)}&utm_content=${encodeURIComponent(thumb ? thumb.utmContent : "direct_" + v)}&debug=1`;
    }
    const medium = source === "meta_ig" ? "paid_social_3x4" : "organic_share";
    const content = thumb ? thumb.utmContent : `direct_variant_${v}`;
    return `${base}?utm_source=${encodeURIComponent(source)}&utm_medium=${medium}&utm_campaign=${encodeURIComponent(ui.utmCampaign)}&utm_content=${encodeURIComponent(content)}`;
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
    const liveUtmUrl = buildUtmUrl(ui.utmThumbId, ui.utmVariant, ui.utmSource, false);
    const testUtmUrl = buildUtmUrl(ui.utmThumbId, ui.utmVariant, ui.utmSource, true);

    const doneAssets = state.assets20.filter(a => a.done).length;
    const filteredAssets = state.assets20.map((a, idx) => ({ ...a, _idx: idx })).filter(a => {
      if (ui.assetFilter === "전체") return true;
      if (ui.assetFilter === "상세 신규섹션") return (a.cat || "").includes("상세");
      return (a.cat || "").includes("썸네일");
    });

    root.innerHTML = `
      <div class="n-page-header">
        <span class="n-page-icon">🧪</span>
        <h1 class="n-page-title">4주차 A/B 테스트 · 실시간 GA4 분석 · 소재 20건</h1>
        <p class="n-page-desc">
          이번 1차 A/B 테스트의 핵심 목표는 <strong>[A안: 제품 장점(70g·1단계 자극) 강조]</strong>와 <strong>[B안: 80년 코지마 브랜드 신뢰 강조]</strong> 중 실제 구매 전환에 더 효과적인 승자 베이스를 검증하는 것입니다.
        </p>
      </div>

      ${renderGa4ScoreboardHtml()}

      <div class="n-h2">
        <span>🚀 공식 배포 중계페이지 (A안 vs B안)</span>
        <button class="n-btn" id="toggleIframeBtn">${ui.showAbPreview ? "🙈 화면 내 모바일 미리보기 닫기" : "📱 화면 내 모바일 미리보기 펼치기"}</button>
      </div>

      <div class="ab-pair-grid">
        <div class="ab-variant-card v-a">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="n-tag red">A안 · 제품 장점 강조 (/a)</span>
            <span style="font-size:12px;color:var(--n-muted);">매칭: 장점 1 썸네일</span>
          </div>
          <strong style="font-size:16px;">“70g 안에 담은 확실한 시원함” (강점 ver)</strong>
          <div style="font-size:12.6px;color:var(--n-muted);">첫 화면에서 70g 초경량 무선 착용감 + 1단계만으로도 강한 EMS 반전 후기(★4.78)로 즉시 설득</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:auto;">
            <a class="n-btn n-btn-coral" href="${esc(SEED.abBaseUrl)}/a" target="_blank" rel="noopener">공식 A안 열기 ↗</a>
            <a class="n-btn" href="${esc(SEED.abBaseUrl)}/a?utm_source=team_test&debug=1" target="_blank" rel="noopener">🛠️ 디버그 모드로 열기 ↗</a>
            <button class="n-btn" onclick="window.copyText('${esc(SEED.abBaseUrl)}/a', 'A안 공식 URL 복사')">URL 복사</button>
          </div>
          ${ui.showAbPreview ? `<div class="ab-iframe-wrap"><iframe src="${esc(SEED.abBaseUrl)}/a?utm_source=team_test" loading="lazy" title="A안 모바일 미리보기"></iframe></div>` : ""}
        </div>

        <div class="ab-variant-card v-b">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="n-tag blue">B안 · 브랜드 신뢰 강조 (/b)</span>
            <span style="font-size:12px;color:var(--n-muted);">매칭: 신뢰 2 썸네일</span>
          </div>
          <strong style="font-size:16px;">“80년 안마의자 명가 코지마가 만든 EMS” (신뢰 ver)</strong>
          <div style="font-size:12.6px;color:var(--n-muted);">고객충성도 9년 연속 1위·80년 복정제형 코지마 기술력 헤리티지를 최상단에 배치해 10만 원대 가격 저항 해소</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:auto;">
            <a class="n-btn n-btn-primary" href="${esc(SEED.abBaseUrl)}/b" target="_blank" rel="noopener">공식 B안 열기 ↗</a>
            <a class="n-btn" href="${esc(SEED.abBaseUrl)}/b?utm_source=team_test&debug=1" target="_blank" rel="noopener">🛠️ 디버그 모드로 열기 ↗</a>
            <button class="n-btn" onclick="window.copyText('${esc(SEED.abBaseUrl)}/b', 'B안 공식 URL 복사')">URL 복사</button>
          </div>
          ${ui.showAbPreview ? `<div class="ab-iframe-wrap"><iframe src="${esc(SEED.abBaseUrl)}/b?utm_source=team_test" loading="lazy" title="B안 모바일 미리보기"></iframe></div>` : ""}
        </div>
      </div>

      <div class="utm-box">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <strong style="font-size:15px;">🔗 오타 제로 · 광고/배포용 UTM 추적 링크 1초 생성기</strong>
          <span style="font-size:12px;color:var(--n-muted);">썸네일을 고르면 매칭되는 도착 시안(/a 또는 /b)이 자동 선택됩니다</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;">
          <div>
            <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">1. 유입 썸네일 소재 (utm_content)</label>
            <select class="inp" id="utmThumbSel">
              ${SEED.thumbnails.map(t => `<option value="${esc(t.id)}" ${ui.utmThumbId === t.id ? "selected" : ""}>${t.selected ? "⭐ " : ""}${esc(t.code)} — ${esc(t.title.slice(0, 18))}</option>`).join("")}
              <option value="direct_none" ${ui.utmThumbId === "direct_none" ? "selected" : ""}>직접 배포 (썸네일 미지정)</option>
            </select>
          </div>
          <div>
            <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">2. 도착 중계페이지</label>
            <select class="inp" id="utmVariantSel">
              <option value="a" ${ui.utmVariant === "a" ? "selected" : ""}>A안 (/a · 제품 장점 강조)</option>
              <option value="b" ${ui.utmVariant === "b" ? "selected" : ""}>B안 (/b · 80년 코지마 신뢰 강조)</option>
            </select>
          </div>
          <div>
            <label style="font-size:12px;color:var(--n-muted);display:block;margin-bottom:3px;">3. 배포 채널 (utm_source)</label>
            <select class="inp" id="utmSourceSel">
              <option value="meta_ig" ${ui.utmSource === "meta_ig" ? "selected" : ""}>meta_ig (인스타·메타 광고)</option>
              <option value="organic" ${ui.utmSource === "organic" ? "selected" : ""}>organic (오가닉·커뮤니티)</option>
              <option value="kakao" ${ui.utmSource === "kakao" ? "selected" : ""}>kakao (카카오톡 공유)</option>
              <option value="naver" ${ui.utmSource === "naver" ? "selected" : ""}>naver (네이버 블로그·카페)</option>
            </select>
          </div>
        </div>
        <div class="utm-url-preview">${esc(liveUtmUrl)}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="n-btn n-btn-primary" id="copyLiveUtmBtn">📋 PM님 · 실제 광고 집행용 UTM 링크 복사</button>
          <button class="n-btn" id="copyTestUtmBtn">🛠️ 팀원 테스트용 링크 복사 (team_test + 실시간 이벤트 오버레이)</button>
        </div>
      </div>

      <div class="n-h2">
        <span>🖼️ 인스타그램 3:4 (1080 × 1440px) 광고 썸네일 갤러리</span>
        <a class="n-btn" href="https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=1559-71" target="_blank" rel="noopener">🎨 피그마 썸네일 보드 원본 ↗</a>
      </div>

      <div class="thumb-winner-box">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:6px;">
          <strong style="font-size:15px;color:var(--n-coral);">⭐ 12/30 팀 투표 최종 선정안 (2종 · 1080×1440px 세로 3:4 규격 완료)</strong>
          <span style="font-size:12px;color:var(--n-muted);">이미지를 클릭하면 원본 해상도로 크게 볼 수 있습니다</span>
        </div>
        <div class="thumb-grid-2">
          ${selectedThumbs.map(t => {
            const matchedUrl = buildUtmUrl(t.id, t.matchVariant, "meta_ig", false);
            return `
              <div class="thumb-card">
                <img class="thumb-img-3x4" src="${esc(t.img)}" alt="${esc(t.title)}" onclick="window.zoomImage('${esc(t.img)}', '${esc(t.code)} — ${esc(t.title)}')" />
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <span class="n-tag ${t.matchVariant === "a" ? "red" : "blue"}">${esc(t.code)}</span>
                  <span class="n-tag">${esc(t.matchLabel)}</span>
                </div>
                <strong style="font-size:14.5px;">${esc(t.title)}</strong>
                <div style="font-size:12px;color:var(--n-muted);">${esc(t.memo)}</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:auto;padding-top:4px;">
                  <button class="n-btn n-btn-primary" onclick="window.copyText('${esc(matchedUrl)}', '${esc(t.code)} 매칭 광고 링크 복사')">📋 매칭 UTM 복사</button>
                  <a class="n-btn" href="${esc(t.figmaNodeUrl)}" target="_blank" rel="noopener">피그마 ↗</a>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>

      <details class="n-toggle" open>
        <summary>🗂️ 나머지 후보 썸네일 아카이브 (4종 · 모두 1080×1440px 리사이즈 완료 — 3차 썸네일 A/B 활용 가능)</summary>
        <div class="n-toggle-body">
          <div class="thumb-grid-4">
            ${candidateThumbs.map(t => {
              const matchedUrl = buildUtmUrl(t.id, t.matchVariant, "meta_ig", false);
              return `
                <div class="thumb-card">
                  <img class="thumb-img-3x4" src="${esc(t.img)}" alt="${esc(t.title)}" onclick="window.zoomImage('${esc(t.img)}', '${esc(t.code)} — ${esc(t.title)}')" />
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
                    <span class="n-tag">${esc(t.code)}</span>
                    <span style="font-size:11px;color:var(--n-muted);">${esc(t.author)}</span>
                  </div>
                  <strong style="font-size:13px;">${esc(t.title)}</strong>
                  <div style="font-size:11.5px;color:var(--n-muted);">${esc(t.memo)}</div>
                  <div style="display:flex;gap:4px;margin-top:auto;padding-top:4px;">
                    <button class="n-btn" style="font-size:11.5px;padding:4px 7px;" onclick="window.copyText('${esc(matchedUrl)}', '${esc(t.code)} UTM 복사')">UTM 복사</button>
                    <a class="n-btn" style="font-size:11.5px;padding:4px 7px;" href="${esc(t.figmaNodeUrl)}" target="_blank" rel="noopener">피그마 ↗</a>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      </details>

      <div class="n-h2">
        <span>📈 A/B 테스트 1~5차 실행 & GA4 결과 기록표 (노션 최종 목표 5회)</span>
        <button class="n-btn" id="unlockAbTableBtn">${ui.unlocked ? "✅ 표 수치 직접 입력 가능" : "✏️ 결과 기록하기 (0129)"}</button>
      </div>

      <div class="n-table-wrap">
        <table class="n-table">
          <thead>
            <tr>
              <th style="width:125px;">회차</th>
              <th>실험 변수 (A vs B 가설)</th>
              <th style="width:185px;">유입 매칭 경로</th>
              <th style="width:110px;">10초 이탈률</th>
              <th style="width:110px;">스크롤 도달률</th>
              <th style="width:110px;">구매 CTA 클릭률</th>
              <th>결과 메모 / 승자 결론</th>
            </tr>
          </thead>
          <tbody>
            ${state.abTests.map((row, idx) => `
              <tr>
                <td style="font-weight:700;">${esc(row.round)}</td>
                <td>${ui.unlocked ? `<input class="inp" data-ab-field="variable" data-ab-idx="${idx}" value="${esc(row.variable)}" />` : esc(row.variable)}</td>
                <td style="font-size:12px;">${ui.unlocked ? `<input class="inp" data-ab-field="channel" data-ab-idx="${idx}" value="${esc(row.channel)}" />` : esc(row.channel)}</td>
                <td>${ui.unlocked ? `<input class="inp" data-ab-field="bounce10s" data-ab-idx="${idx}" value="${esc(row.bounce10s)}" />` : `<span class="n-tag yellow">${esc(row.bounce10s)}</span>`}</td>
                <td>${ui.unlocked ? `<input class="inp" data-ab-field="scroll40" data-ab-idx="${idx}" value="${esc(row.scroll40)}" />` : `<span class="n-tag blue">${esc(row.scroll40)}</span>`}</td>
                <td>${ui.unlocked ? `<input class="inp" data-ab-field="ctaRate" data-ab-idx="${idx}" value="${esc(row.ctaRate)}" />` : `<span class="n-tag green">${esc(row.ctaRate)}</span>`}</td>
                <td style="color:var(--n-muted);">${ui.unlocked ? `<input class="inp" data-ab-field="memo" data-ab-idx="${idx}" value="${esc(row.memo)}" />` : esc(row.memo)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>

      <div class="n-h2">
        <span>✅ 개선 소재 20건 달성 체크리스트 (현재 완료 ${doneAssets} / ${state.assets20.length}건)</span>
        <button class="n-btn n-btn-primary" id="addAssetBtn">+ 소재 항목 추가</button>
      </div>

      <div class="n-db-tabs">
        ${["전체", "상세 신규섹션", "광고 썸네일 (3:4)"].map(f => `
          <button class="n-db-tab ${ui.assetFilter === f ? "active" : ""}" data-asset-tab="${esc(f)}">${esc(f)}</button>
        `).join("")}
      </div>

      <div class="n-table-wrap">
        <table class="n-table">
          <thead>
            <tr>
              <th style="width:48px;text-align:center;">완료</th>
              <th style="width:48px;">No</th>
              <th style="width:130px;">분류</th>
              <th>제작 소재명 (섹션 / 썸네일 규격)</th>
              <th style="width:115px;">담당</th>
              <th>해결한 진단 문제 / 고객 페인포인트</th>
              <th style="width:60px;text-align:center;">관리</th>
            </tr>
          </thead>
          <tbody>
            ${filteredAssets.map(a => `
              <tr>
                <td style="text-align:center;">
                  <input type="checkbox" data-toggle-asset="${a._idx}" ${a.done ? "checked" : ""} />
                </td>
                <td style="font-weight:700;">#${a.no}</td>
                <td><span class="n-tag ${(a.cat || "").includes("썸네일") ? "red" : "blue"}">${esc(a.cat)}</span></td>
                <td style="font-weight:600;text-decoration:${a.done ? "none" : "none"};">${esc(a.title)}</td>
                <td><span class="n-tag">${esc(a.owner)}</span></td>
                <td style="color:var(--n-muted);font-size:12px;">${esc(a.targetIssue)}</td>
                <td style="text-align:center;">
                  <button class="n-btn" data-edit-asset="${a._idx}" style="padding:2px 7px;font-size:11px;">수정</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;

    // Bind AB Tab Events
    bindGa4ScoreboardEvents();
    document.getElementById("toggleIframeBtn").onclick = () => {
      ui.showAbPreview = !ui.showAbPreview;
      render();
    };
    document.getElementById("utmThumbSel").onchange = e => {
      ui.utmThumbId = e.target.value;
      const found = SEED.thumbnails.find(t => t.id === ui.utmThumbId);
      if (found) ui.utmVariant = found.matchVariant;
      render();
    };
    document.getElementById("utmVariantSel").onchange = e => {
      ui.utmVariant = e.target.value;
      render();
    };
    document.getElementById("utmSourceSel").onchange = e => {
      ui.utmSource = e.target.value;
      render();
    };
    document.getElementById("copyLiveUtmBtn").onclick = () => {
      window.copyText(liveUtmUrl, "실제 광고·배포용 UTM 링크 복사");
    };
    document.getElementById("copyTestUtmBtn").onclick = () => {
      window.copyText(testUtmUrl, "팀원 테스트용(GA4 분리) 링크 복사");
    };

    document.getElementById("unlockAbTableBtn").onclick = () => {
      if (!ui.unlocked) requireUnlock(() => render());
      else persistState(false);
    };

    root.querySelectorAll("[data-ab-field]").forEach(inp => {
      inp.onchange = () => {
        const idx = Number(inp.dataset.abIdx);
        const field = inp.dataset.abField;
        state.abTests[idx][field] = inp.value;
        addLog(`A/B 테스트 ${state.abTests[idx].round} 기록 업데이트`);
        persistState(true);
      };
    });

    document.getElementById("addAssetBtn").onclick = () => openAddAssetModal(null);
    root.querySelectorAll("[data-asset-tab]").forEach(btn => {
      btn.onclick = () => { ui.assetFilter = btn.dataset.assetTab; render(); };
    });
    root.querySelectorAll("[data-toggle-asset]").forEach(chk => {
      chk.onchange = () => {
        if (!ui.unlocked) {
          chk.checked = !chk.checked;
          requireUnlock(() => {});
          return;
        }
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
        <div class="n-card">
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">
            <input class="inp" id="revSearchInp" value="${esc(ui.revQuery)}" placeholder="리뷰 원문 검색 (예: 워치, 1단계, 사무실, 종아리, 부모님, 겔패드)" style="max-width:420px;" />
            <label style="display:inline-flex;align-items:center;gap:5px;font-size:12.8px;cursor:pointer;">
              <input type="checkbox" id="revPhotoChk" ${ui.revPhotoOnly ? "checked" : ""} /> 포토 리뷰만 보기
            </label>
            <span style="margin-left:auto;font-size:12.5px;color:var(--n-muted);">검색 결과 <strong>${matched.length}</strong> / ${reviewsData.length}건 (평균 ★4.78)</span>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            ${revTags.map(tag => `
              <button class="n-btn ${ui.revTag === tag ? "n-btn-primary" : ""}" data-rev-tag="${esc(tag)}" style="padding:3px 9px;font-size:12px;">${esc(tag)}</button>
            `).join("")}
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:12px;">
          ${matched.slice(0, 60).map(r => {
            const maskedQuote = `"${maskBrandForQuote(r.text)}" — ${r.author} (${r.date})`;
            return `
              <div class="n-card" style="margin-bottom:0;display:flex;flex-direction:column;gap:7px;">
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--n-muted);">
                  <span><strong style="color:#E6A100;">★ ${r.rating}</strong> · #${r.no} · ${esc(r.author)}</span>
                  <span>${esc(r.date)} ${r.hasPhoto ? "📷" : ""}</span>
                </div>
                <div style="font-size:13px;line-height:1.55;white-space:pre-line;">${esc(r.text)}</div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:auto;padding-top:6px;">
                  <div style="display:flex;gap:4px;flex-wrap:wrap;">
                    ${(r.tags || []).map(t => `<span class="n-tag">${esc(t)}</span>`).join("")}
                  </div>
                  <button class="n-btn" data-copy-quote="${esc(maskedQuote)}" style="padding:3px 8px;font-size:11.5px;flex-shrink:0;">📋 마스킹 인용 복사</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
        ${matched.length > 60 ? `<p style="text-align:center;color:var(--n-muted);font-size:12.5px;margin-top:14px;">상위 60건을 표시 중입니다. 검색어나 태그로 더 좁혀보세요.</p>` : ""}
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
          <button class="n-btn" id="unlockDiagBtn">${ui.unlocked ? "✅ 직접 수정 가능" : "✏️ 상태 수정 (0129)"}</button>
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
        <span class="n-page-icon">💬</span>
        <h1 class="n-page-title">실구매 리뷰 261건 · EMS 심의 검수</h1>
        <p class="n-page-desc">네이버 스마트스토어 실구매 리뷰 261건(★4.78) 원문 검색·마스킹 인용 복사와 공산품 EMS 의료기기 오인 금지어 검수 도구입니다.</p>
      </div>

      <div class="n-db-tabs">
        <button class="n-db-tab ${ui.toolSubTab === "reviews" ? "active" : ""}" data-tool-sub="reviews">💬 실구매 리뷰 261건 검색기</button>
        <button class="n-db-tab ${ui.toolSubTab === "compliance" ? "active" : ""}" data-tool-sub="compliance">🛡️ EMS 심의 · 주의어 실시간 검수</button>
        <button class="n-db-tab ${ui.toolSubTab === "diag" ? "active" : ""}" data-tool-sub="diag">🔍 기존 상세 부족점 진단 요약</button>
      </div>

      ${bodyHtml}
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
        <span class="n-page-icon">📋</span>
        <h1 class="n-page-title">주차별 PD님 · 본사 보고 메뉴판</h1>
        <p class="n-page-desc">매주 PD님 미팅 및 중간·최종 발표 때 여러 창을 띄울 필요 없이, 주차별 핵심 성과·시안·증빙·확인 안건을 한 화면에서 바로 시연하고 공유하는 메뉴판입니다.</p>
      </div>

      <div class="n-db-tabs">
        ${state.pdMenus.map(m => `
          <button class="n-db-tab ${ui.pdWeek === m.weekKey ? "active" : ""}" data-pd-week="${esc(m.weekKey)}">
            ${m.weekKey === "w4" ? "⭐ " : ""}${esc(m.label)}
          </button>
        `).join("")}
      </div>

      <div class="n-card" style="background:linear-gradient(180deg,#FFFDF7 0%,#FFFFFF 110px);border-color:#E8DEC0;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="n-tag ${statusTagClass}">${esc(wk.status)}</span>
            <strong style="font-size:13.5px;color:var(--n-muted);">${esc(wk.label)} (${esc(wk.period)})</strong>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="n-btn n-btn-primary" id="copyPdSlackBtn">📋 슬랙 PD님 보고용 요약본 1초 복사</button>
            <button class="n-btn" id="editPdHeaderBtn">✏️ 요약 수정</button>
          </div>
        </div>
        <h2 style="margin:4px 0 6px;font-size:18.5px;line-height:1.4;">${esc(wk.headline)}</h2>
        <p style="margin:0;color:var(--n-muted);font-size:13.3px;">${esc(wk.summary)}</p>
      </div>

      <div class="n-h2">
        <span>📂 ${esc(wk.label)} 핵심 산출물 메뉴판 (${(wk.deliverables || []).length}건 · 클릭 시 즉시 시연)</span>
        <button class="n-btn n-btn-primary" id="addPdDelivBtn">+ 산출물 카드 추가</button>
      </div>

      <div class="grid-2">
        ${(wk.deliverables || []).map((d, dIdx) => {
          const isInternal = String(d.url || "").startsWith("#tab:");
          const targetTab = isInternal ? d.url.replace("#tab:", "") : "";
          return `
            <div class="n-card" style="margin-bottom:0;display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="n-tag ${/A안|3:4/.test(d.badge) ? "red" : (/B안|배포/.test(d.badge) ? "blue" : "purple")}">${esc(d.badge)}</span>
                <button class="n-btn" data-edit-pdd="${dIdx}" style="padding:1px 7px;font-size:11px;">수정</button>
              </div>
              <strong style="font-size:15px;">${esc(d.title)}</strong>
              <div style="font-size:12.5px;color:var(--n-muted);">${esc(d.desc)}</div>
              <div style="display:flex;gap:6px;margin-top:auto;padding-top:4px;flex-wrap:wrap;">
                ${isInternal
                  ? `<button class="n-btn n-btn-primary" data-jump-tab="${esc(targetTab)}">대시보드 내 해당 탭 열기 →</button>`
                  : `<a class="n-btn n-btn-primary" href="${esc(d.url)}" target="_blank" rel="noopener">바로 열기 ↗</a>
                     <button class="n-btn" onclick="window.copyText('${esc(d.url)}', '산출물 링크 복사')">링크 복사</button>`}
              </div>
            </div>
          `;
        }).join("")}
      </div>

      <div class="n-h2">
        <span>📊 ${esc(wk.label)} 누적 KPI 목표 vs 현재 실측 달성치 (홈 KPI 표 자동 연동)</span>
      </div>

      <div class="n-table-wrap">
        <table class="n-table">
          <thead>
            <tr>
              <th style="width:85px;">구분</th>
              <th>누적 KPI 지표명</th>
              <th>${esc(wk.label)} 목표치</th>
              <th>8주차 최종 목표</th>
              <th>현재 1팀 달성치</th>
              <th style="width:90px;">진행률</th>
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

      <div class="n-h2">
        <span>🙋 PD님 · 본사 총괄 PM님 확인 및 의사결정 안건 (${(wk.agendas || []).length}건)</span>
        <div style="display:flex;gap:6px;">
          <button class="n-btn" id="unlockPdAgendaBtn">${ui.unlocked ? "✅ 회신 메모 직접 입력 가능" : "✏️ 회신 기록 (0129)"}</button>
          <button class="n-btn n-btn-primary" id="addPdAgendaBtn">+ 확인 안건 추가</button>
        </div>
      </div>

      <div class="n-table-wrap">
        <table class="n-table">
          <thead>
            <tr>
              <th style="width:60px;text-align:center;">해결</th>
              <th>PD님 · 본사 확인 요청 내용</th>
              <th style="width:320px;">회신 결론 / 결정 사항 메모</th>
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
                    ? `<input class="inp" data-pd-ag-reply="${aIdx}" value="${esc(ag.reply || "")}" placeholder="PD님 답변 메모..." />`
                    : `<span style="color:var(--n-green);font-weight:600;">${esc(ag.reply || "-")}</span>`}
                </td>
              </tr>
            `).join("") : `<tr><td colspan="3" style="text-align:center;color:var(--n-muted);padding:16px;">등록된 확인 안건이 없습니다. 우측 상단 [+ 확인 안건 추가]로 등록해 보세요.</td></tr>`}
          </tbody>
        </table>
      </div>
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
        ui.tab = btn.dataset.jumpTab;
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

  // Main Render Dispatcher
  function render() {
    updateNavUI();
    updateLockBtn();
    updateNotionBtn();
    const root = document.getElementById("viewRoot");
    if (!root) return;
    if (ui.tab === "home") renderHome(root);
    else if (ui.tab === "pd") renderPdTab(root);
    else if (ui.tab === "ab") renderAbTab(root);
    else renderToolsTab(root);
  }

  async function init() {
    renderActorGrid();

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
    };

    document.getElementById("notionSyncBtn").onclick = openNotionConnectModal;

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

    // Pull live GA4 / A/B funnel events
    loadLiveAnalytics(false);

    // Check optional live Notion API connection silently
    syncWithNotion(true);
  }

  init();
})();
