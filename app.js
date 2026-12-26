(function () {
  const SEED = window.HUB_SEED;
  let reviewsData = [];
  let notionSeed = { tasks: [], docs: [] };

  const ui = {
    tab: "home",
    actor: localStorage.getItem("t1_actor") || "김은혜",
    unlocked: sessionStorage.getItem("t1_unlocked") === "1",
    taskFilter: "upcoming",
    compareSelected: ["v3_joint", "eunhye_a04", "jungmin_s01"],
    compareWidth: 370,
    thumbSelectedId: "th_watch_reverse",
    thumbFeedMode: "naver",
    customThumb: {
      badgeText: "70년 코지마 EMS",
      headline: "시계? 아뇨, 마사지기입니다",
      subcopy: "선 없이 착! 회의실에서도 티 안 나는 15분",
      bgImg: "./attach_arm.jpg"
    },
    revTab: "reviews",
    revQuery: "",
    revTag: "전체",
    revPhotoOnly: false,
    complianceInput: "스마트워치처럼 가벼운 코지비트! 어깨 통증 완화와 물리치료 효과를 집에서도 느껴보세요. 출산 직후 산후 손목·다리 붓기 제거에도 추천합니다. 지금 애플워치 디자인 마사지기를 96,000원에 만나보세요."
  };

  let state = {
    tasks: [],
    kpis: JSON.parse(JSON.stringify(SEED.kpis)),
    designComments: {},
    masterSelections: {},
    abTests: JSON.parse(JSON.stringify(SEED.abTests)),
    diagnoses: JSON.parse(JSON.stringify(SEED.diagnoses)),
    globalChecklist: JSON.parse(JSON.stringify(SEED.globalChecklist)),
    logs: [
      { time: "2026-12-26 16:30", actor: "시스템", msg: "1팀 노션 대시보드 · 피그마 시안 5종 · 리뷰 261건 초기 동기화 완료" }
    ]
  };

  SEED.designs.forEach(d => { state.designComments[d.id] = JSON.parse(JSON.stringify(d.comments || [])); });
  SEED.masterSlots.forEach(s => { state.masterSelections[s.slotId] = s.selected; });

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("show"), 2400);
  }

  function addLog(msg) {
    const now = new Date();
    const pad = n => String(n).padStart(2, "0");
    const ts = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
    state.logs.unshift({ time: ts, actor: ui.actor, msg });
    if (state.logs.length > 50) state.logs.length = 50;
  }

  async function persistState(silent) {
    try { localStorage.setItem("cozybeat_t1_hub_state", JSON.stringify(state)); } catch {}
    try {
      const r = await fetch("/api/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state })
      });
      if (r.ok) {
        document.getElementById("syncStatusText").textContent = "저장 완료 (" + new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }) + ")";
        if (!silent) showToast("✅ 서버에 변경사항이 저장되었습니다 (" + ui.actor + ")");
        return;
      }
    } catch {}
    if (!silent) showToast("💾 브라우저 저장소에 저장되었습니다");
  }

  function requireUnlock(onSuccess) {
    if (ui.unlocked) { onSuccess(); return; }
    openModal(`
      <h3 style="margin:0 0 6px;">🔓 1팀 편집 잠금 해제</h3>
      <p style="margin:0 0 14px;color:var(--muted);font-size:13px;">실수로 데이터가 덮어써지는 것을 막기 위해 1팀 비밀번호(4자리)를 입력하면 편집 모드가 켜집니다.</p>
      <div style="display:flex;gap:8px;">
        <input class="inp" id="pinInput" type="password" placeholder="1팀 PIN 4자리" value="" style="max-width:200px;" />
        <button class="btn btn-primary" id="pinConfirmBtn">잠금 해제</button>
        <button class="btn" id="pinCancelBtn">취소</button>
      </div>
    `);
    const inp = document.getElementById("pinInput");
    inp.focus();
    const confirm = () => {
      if (inp.value.trim() === SEED.teamPin) {
        ui.unlocked = true;
        sessionStorage.setItem("t1_unlocked", "1");
        updateLockBtn();
        closeModal();
        showToast("🔓 편집 모드가 켜졌습니다 (" + ui.actor + ")");
        onSuccess();
      } else {
        showToast("❌ 비밀번호가 맞지 않습니다");
      }
    };
    document.getElementById("pinConfirmBtn").onclick = confirm;
    document.getElementById("pinCancelBtn").onclick = closeModal;
    inp.onkeydown = e => { if (e.key === "Enter") confirm(); };
  }

  function openModal(html) {
    const bd = document.getElementById("modalBackdrop");
    const box = document.getElementById("modalBox");
    box.innerHTML = html;
    bd.classList.add("open");
  }
  function closeModal() {
    document.getElementById("modalBackdrop").classList.remove("open");
  }
  document.getElementById("modalBackdrop").addEventListener("click", e => {
    if (e.target.id === "modalBackdrop") closeModal();
  });

  window.zoomImage = function (src, caption) {
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;gap:16px;margin-bottom:10px;">
        <strong>${esc(caption || "원본 이미지 보기")}</strong>
        <button class="btn btn-sm" onclick="document.getElementById('modalBackdrop').classList.remove('open')">닫기 ✕</button>
      </div>
      <img src="${esc(src)}" alt="${esc(caption)}" style="max-width:85vw;max-height:78vh;display:block;margin:0 auto;border-radius:10px;" />
    `);
  };

  function updateLockBtn() {
    const btn = document.getElementById("lockBtn");
    if (ui.unlocked) {
      btn.textContent = "🔓 편집 가능 (" + ui.actor + ")";
      btn.classList.add("unlocked");
    } else {
      btn.textContent = "🔒 읽기 전용 (잠금 해제)";
      btn.classList.remove("unlocked");
    }
  }

  function renderActors() {
    const grid = document.getElementById("actorGrid");
    grid.innerHTML = SEED.members.map(m => `
      <button class="actor-chip ${ui.actor === m.id ? "active" : ""}" data-actor="${esc(m.id)}" title="${esc(m.role)}">${esc(m.id)}</button>
    `).join("");
    grid.querySelectorAll(".actor-chip").forEach(b => {
      b.onclick = () => {
        ui.actor = b.dataset.actor;
        localStorage.setItem("t1_actor", ui.actor);
        renderActors();
        updateLockBtn();
        if (ui.tab === "home") renderView();
        showToast("👤 작업자 전환: " + ui.actor);
      };
    });
  }

  const TAB_META = {
    home: ["홈 · 1팀 통합 컨트롤타워", "12/26 통합 미팅 핵심 결정 · 노션 일정 동기화 · 8주 마일스톤 · 채널 대문"],
    compare: ["팀원 시안 비교 보드 (피그마 원본 100%)", "코드 왜곡 없이 피그마 원본 이미지를 모바일/상세 폭으로 나란히 놓고 팀 코멘트를 남깁니다"],
    master: ["마스터 페이지 조립 보드 (본사 시니어 디자이너 전달용)", "12/26 본사 합의: 구간별 베스트 시안을 골라 종합 ‘마스터 페이지 1개’를 확정합니다"],
    thumbs: ["썸네일 실전 피드 미리보기 & A/B 퍼널", "네이버 쇼핑 검색창(경쟁사 옆)과 인스타 광고 피드에서 클릭력을 시뮬레이션하고 GA4 결과를 기록합니다"],
    reviews: ["실구매 리뷰 261건 & 부족점 진단", "업로드된 네이버 스마트스토어 리뷰 261건 전체 키워드·태그 검색 및 카피 원클릭 복사"],
    compliance: ["EMS 심의 · 팩트 & 글로벌 가이던스 검수기", "의료기기 오인 금지어·상표·가격 주의어를 1초 만에 검수하고 5·6팀 글로벌 가이던스를 점검합니다"],
    kpi: ["1팀 KPI 진척도 & 회의록·에셋 아카이브", "기본·확장 KPI 10개 달성률 업데이트 및 12/26·12/17·12/14 공식 기준 아카이브"]
  };

  function switchTab(tab) {
    ui.tab = tab;
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
    const meta = TAB_META[tab] || TAB_META.home;
    document.getElementById("pageTitle").textContent = meta[0];
    document.getElementById("pageSub").textContent = meta[1];
    renderView();
  }

  function renderView() {
    const root = document.getElementById("viewRoot");
    if (ui.tab === "home") return renderHome(root);
    if (ui.tab === "compare") return renderCompare(root);
    if (ui.tab === "master") return renderMaster(root);
    if (ui.tab === "thumbs") return renderThumbs(root);
    if (ui.tab === "reviews") return renderReviews(root);
    if (ui.tab === "compliance") return renderCompliance(root);
    if (ui.tab === "kpi") return renderKpi(root);
  }

  /* 1. HOME */
  function renderHome(root) {
    const avgProgress = Math.round(state.kpis.reduce((s, k) => s + Number(k.progress || 0), 0) / state.kpis.length);
    const todayStr = "2026-12-26";
    let filtered = state.tasks.slice();
    if (ui.taskFilter === "upcoming") filtered = filtered.filter(t => !t.done && (!t.date || t.date >= "2026-12-25"));
    else if (ui.taskFilter === "mine") filtered = filtered.filter(t => (t.assignees || []).some(a => a.includes(ui.actor) || a.includes("1팀 전체")));
    else if (ui.taskFilter === "done") filtered = filtered.filter(t => t.done);

    root.innerHTML = `
      <div class="alert-banner">
        <div>
          <strong>📢 [12/26(토) 복정제형 1~6팀 전체 통합 미팅 핵심 확정사항]</strong>
          <ul>
            <li><b>실매출 채택 &amp; 비공개 결제 링크 개방</b>: 본사 평가 극찬! 검색 비노출 ‘일부 공개’ 결제 상세페이지가 열려 우리 중계페이지 → 실결제 퍼널 직결 가능</li>
            <li><b>시니어 디자이너 지원 원칙</b>: 개별 요청 금지, 팀에서 통합한 <b>‘마스터 페이지 딱 1개’</b>만 공식 요청 (좌측 [마스터 페이지 조립기] 활용)</li>
            <li><b>⚠️ MCP 작업로그 필수</b>: 본사 PM님이 <code>kb_work_log</code>를 직접 열람 중! 작업 후 반드시 각자 이름으로 로그 적층 챙기기</li>
          </ul>
        </div>
        <button class="btn btn-sm" style="flex-shrink:0;" onclick="document.querySelector('[data-tab=kpi]').click()">회의록 전문 보기 →</button>
      </div>

      <div class="grid-4">
        <div class="card stat-card">
          <span class="tag">D-2 직전 마감</span>
          <b>12/28 (월)</b>
          <span>11:00 시안 5개 · 12:00 중간발표 PPT</span>
        </div>
        <div class="card stat-card">
          <span class="tag blue">중간발표회</span>
          <b>12/31 (목)</b>
          <span>14:00~16:00 온라인 · 가설/전후 검증</span>
        </div>
        <div class="card stat-card">
          <span class="tag green">1팀 KPI 평균 달성률</span>
          <b>${avgProgress}%</b>
          <span>진단 30건 · 리뷰 300건 100% 완료</span>
        </div>
        <div class="card stat-card">
          <span class="tag amber">실구매 VOC DB</span>
          <b>${reviewsData.length}건</b>
          <span>본품 리뷰 원문 전체 검색 가능</span>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div class="card-head">
          <h2>🔗 흩어진 1팀 채널 한눈에 열기 (통합 대문)</h2>
          <span style="font-size:12px;color:var(--muted);">노션 · 피그마 · 본사 에셋 441컷 · 가이드 원클릭 이동</span>
        </div>
        <div class="link-grid">
          ${SEED.quickLinks.map(l => `
            <a class="link-card" href="${esc(l.url)}" target="_blank" rel="noopener">
              <span class="tag gray">${esc(l.badge)}</span>
              <strong>${esc(l.title)} ↗</strong>
              <small>${esc(l.desc)}</small>
            </a>
          `).join("")}
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <h2>📅 1팀 일정 · 할 일 (노션 DB 동기화 · ${state.tasks.length}건)</h2>
            <button class="btn btn-sm btn-primary" id="addTaskBtn">+ 할 일 추가</button>
          </div>
          <div class="filter-bar">
            <button class="chip ${ui.taskFilter === "upcoming" ? "active" : ""}" data-tf="upcoming">🔥 다가오는 일정 (12/25~)</button>
            <button class="chip ${ui.taskFilter === "mine" ? "active" : ""}" data-tf="mine">👤 ${esc(ui.actor)} 관련</button>
            <button class="chip ${ui.taskFilter === "all" ? "active" : ""}" data-tf="all">전체 보기</button>
            <button class="chip ${ui.taskFilter === "done" ? "active" : ""}" data-tf="done">완료됨</button>
          </div>
          <div style="max-height:400px;overflow-y:auto;">
            ${filtered.length === 0 ? `<p style="color:var(--muted);padding:12px;">해당 조건의 일정이 없습니다.</p>` : filtered.map(t => `
              <div class="task-row ${t.done ? "done" : ""}">
                <input type="checkbox" ${t.done ? "checked" : ""} data-tid="${esc(t.id)}" class="task-chk" style="cursor:pointer;width:16px;height:16px;" />
                <span class="task-date">${esc(t.date || "상시")}</span>
                <div class="task-title">
                  ${esc(t.title)}
                  ${t.note ? `<div style="font-size:11.5px;color:var(--muted);font-weight:400;">${esc(t.note)}</div>` : ""}
                </div>
                <span class="tag ${t.category === "마감" ? "" : "gray"}">${esc((t.assignees || []).join("·") || t.category)}</span>
                ${t.link ? `<a class="btn btn-sm" href="${esc(t.link)}" target="_blank" rel="noopener">링크 ↗</a>` : ""}
              </div>
            `).join("")}
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <h2>🗺️ 8주 마일스톤 &amp; 1팀 R&amp;R</h2>
            <span class="tag blue">현재: 3~4주차 전환점</span>
          </div>
          <table class="data-table" style="margin-bottom:16px;">
            <thead><tr><th>주차</th><th>핵심 목표 (누적 기준)</th><th>상태</th></tr></thead>
            <tbody>
              <tr><td><b>1~2주</b> (~12/18)</td><td>진단 30건 · 리뷰 300건 · 시안 v1(소재 5)</td><td><span class="tag green">완료</span></td></tr>
              <tr><td><b>3주</b> (12/21~26)</td><td>개인 시안 4종 + 공동 V3 · 12/26 전체 통합 미팅</td><td><span class="tag green">완료</span></td></tr>
              <tr style="background:#FFF8F5;"><td><b>4주</b> (12/28~31)</td><td>12/28 시안 5종·PPT 제출 · A/B 1차 · 12/31 중간발표</td><td><span class="tag">진행중</span></td></tr>
              <tr><td><b>5~6주</b> (1/4~15)</td><td>일부 공개 결제/스토어 1차 적용 · A/B 2~4차 · 최종안</td><td><span class="tag gray">예정</span></td></tr>
              <tr><td><b>7~8주</b> (1/18~29)</td><td>A/B 5차 · 3주 전환율 실측 마감 · 1/29 최종발표</td><td><span class="tag gray">예정</span></td></tr>
            </tbody>
          </table>
          <h3 style="font-size:13.5px;margin:10px 0 8px;">👥 마케팅 1팀 역할 분담</h3>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            ${SEED.members.map(m => `
              <div style="padding:9px 11px;border:1px solid var(--line);border-radius:10px;background:#FAF9F7;">
                <strong style="color:${m.color};">${esc(m.id)}</strong>
                <div style="font-size:11.8px;color:var(--muted);">${esc(m.role)}</div>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll("[data-tf]").forEach(b => {
      b.onclick = () => { ui.taskFilter = b.dataset.tf; renderHome(root); };
    });
    root.querySelectorAll(".task-chk").forEach(chk => {
      chk.onchange = () => {
        const target = state.tasks.find(x => x.id === chk.dataset.tid);
        if (!target) return;
        if (!ui.unlocked) {
          chk.checked = !chk.checked;
          requireUnlock(() => {
            target.done = !target.done;
            addLog(`일정 상태 변경: "${target.title}" → ${target.done ? "완료" : "할 일"}`);
            persistState(false);
            renderHome(root);
          });
          return;
        }
        target.done = chk.checked;
        addLog(`일정 상태 변경: "${target.title}" → ${target.done ? "완료" : "할 일"}`);
        persistState(false);
        renderHome(root);
      };
    });

    document.getElementById("addTaskBtn").onclick = () => {
      requireUnlock(() => {
        openModal(`
          <h3 style="margin:0 0 12px;">+ 새 팀 할 일 / 일정 추가</h3>
          <div style="display:grid;gap:10px;min-width:340px;">
            <input class="inp" id="ntTitle" placeholder="할 일 제목 (예: 마스터 페이지 시니어 디자이너 요청본 확정)" />
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <input class="inp" id="ntDate" type="date" value="2026-12-28" />
              <input class="inp" id="ntOwner" placeholder="담당 (예: 1팀 전체, 김은혜)" value="${esc(ui.actor)}" />
            </div>
            <input class="inp" id="ntNote" placeholder="메모 / 출처 (선택)" />
            <div style="display:flex;gap:8px;justify-content:flex-end;">
              <button class="btn" onclick="document.getElementById('modalBackdrop').classList.remove('open')">취소</button>
              <button class="btn btn-primary" id="ntSaveBtn">추가 후 저장</button>
            </div>
          </div>
        `);
        document.getElementById("ntSaveBtn").onclick = () => {
          const title = document.getElementById("ntTitle").value.trim();
          if (!title) return showToast("제목을 입력해 주세요");
          state.tasks.unshift({
            id: "custom_" + Date.now(),
            title,
            date: document.getElementById("ntDate").value,
            assignees: [document.getElementById("ntOwner").value.trim() || ui.actor],
            category: "일정",
            note: document.getElementById("ntNote").value.trim(),
            done: false
          });
          addLog(`새 일정 추가: "${title}"`);
          closeModal();
          persistState(false);
          renderHome(root);
        };
      });
    };
  }

  /* 2. COMPARE BOARD */
  function renderCompare(root) {
    const activeDesigns = SEED.designs.filter(d => ui.compareSelected.includes(d.id));
    root.innerHTML = `
      <div class="card" style="margin-bottom:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
          <div class="filter-bar" style="margin:0;">
            <strong style="font-size:12.5px;margin-right:4px;">비교할 시안 선택:</strong>
            ${SEED.designs.map(d => `
              <button class="chip ${ui.compareSelected.includes(d.id) ? "active" : ""}" data-cid="${esc(d.id)}">
                ${esc(d.author.split(" ")[0])} · ${esc(d.badge)}
              </button>
            `).join("")}
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            <span style="font-size:12px;color:var(--muted);">화면 폭:</span>
            <button class="btn btn-sm ${ui.compareWidth === 370 ? "btn-primary" : ""}" data-cw="370">모바일 370px</button>
            <button class="btn btn-sm ${ui.compareWidth === 480 ? "btn-primary" : ""}" data-cw="480">와이드 480px</button>
          </div>
        </div>
      </div>

      <div class="compare-columns" style="grid-template-columns: repeat(${Math.max(1, activeDesigns.length)}, minmax(${ui.compareWidth}px, 1fr));">
        ${activeDesigns.map(d => {
          const comments = state.designComments[d.id] || [];
          return `
            <div class="phone-col">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:8px;">
                <div>
                  <span class="tag">${esc(d.badge)} · ${esc(d.updated)}</span>
                  <h3 style="margin:5px 0 2px;font-size:14.5px;">${esc(d.title)}</h3>
                </div>
                <a class="btn btn-sm" href="${esc(d.figmaUrl)}" target="_blank" rel="noopener">피그마 ↗</a>
              </div>
              <p style="margin:0 0 10px;font-size:12.2px;color:var(--muted);">${esc(d.summary)}</p>

              <div class="phone-viewport">
                ${d.images.map(img => `
                  <div class="fig-cap">📌 ${esc(img.label)} (클릭해 확대)</div>
                  <img src="${esc(img.src)}" alt="${esc(img.label)}" loading="lazy" onclick="zoomImage('${esc(img.src)}', '${esc(d.title + " - " + img.label)}')" />
                `).join("")}
              </div>

              <div class="comment-box">
                <strong style="font-size:12.5px;display:block;margin-bottom:6px;">💬 팀원 피드백 (${comments.length})</strong>
                ${comments.map(c => `
                  <div class="comment-item">
                    <b>${esc(c.author)}</b> <span style="color:var(--muted);font-size:11px;">${esc(c.date)}</span><br/>
                    ${esc(c.text)}
                  </div>
                `).join("")}
                <div style="display:flex;gap:6px;margin-top:8px;">
                  <input class="inp" placeholder="${esc(ui.actor)} 이름으로 피드백 남기기..." data-cinput="${esc(d.id)}" style="font-size:12.2px;padding:6px 9px;" />
                  <button class="btn btn-sm btn-primary" data-csend="${esc(d.id)}">등록</button>
                </div>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;

    root.querySelectorAll("[data-cid]").forEach(b => {
      b.onclick = () => {
        const id = b.dataset.cid;
        if (ui.compareSelected.includes(id)) {
          if (ui.compareSelected.length === 1) return showToast("최소 1개 시안은 선택되어 있어야 합니다");
          ui.compareSelected = ui.compareSelected.filter(x => x !== id);
        } else {
          ui.compareSelected.push(id);
        }
        renderCompare(root);
      };
    });
    root.querySelectorAll("[data-cw]").forEach(b => {
      b.onclick = () => { ui.compareWidth = Number(b.dataset.cw); renderCompare(root); };
    });
    root.querySelectorAll("[data-csend]").forEach(btn => {
      btn.onclick = () => {
        const did = btn.dataset.csend;
        const inp = root.querySelector(`[data-cinput="${did}"]`);
        const txt = inp.value.trim();
        if (!txt) return;
        requireUnlock(() => {
          if (!state.designComments[did]) state.designComments[did] = [];
          state.designComments[did].push({ author: ui.actor, date: "12/26", text: txt });
          addLog(`시안 코멘트 등록 (${did}): "${txt.slice(0, 28)}"`);
          persistState(false);
          renderCompare(root);
        });
      };
    });
  }

  /* 3. MASTER PAGE ASSEMBLER */
  function renderMaster(root) {
    const pickedList = SEED.masterSlots.map(slot => {
      const selId = state.masterSelections[slot.slotId] || slot.selected;
      const opt = slot.options.find(o => o.id === selId) || slot.options[0];
      return { slot, opt };
    });

    root.innerHTML = `
      <div class="card" style="margin-bottom:16px;background:var(--surface-warm);border-color:#F5D0C8;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div>
            <strong style="color:var(--coral-dark);font-size:14px;">🎯 12/26 본사 통합 미팅 결정: “시니어 디자이너에게는 종합된 ‘마스터 페이지 1개’만 공식 요청”</strong>
            <p style="margin:3px 0 0;font-size:12.5px;color:var(--muted);">피그마 포스트잇에서 팀원들이 합의한 베스트 구간을 골라 조립하면 우측에 최종 마스터 시안 흐름과 요청 명세서가 완성됩니다.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <a class="btn" href="./bridge.html?variant=master&amp;utm_source=hub_test&amp;preview=1" target="_blank" rel="noopener">🚀 이 조합 그대로 GA4 중계 페이지 열기 ↗</a>
            <button class="btn btn-primary" id="copyMasterSpecBtn">📋 본사 디자이너 요청 명세서 복사</button>
          </div>
        </div>
      </div>

      <div class="master-layout">
        <div>
          ${SEED.masterSlots.map(slot => {
            const selId = state.masterSelections[slot.slotId] || slot.selected;
            return `
              <div class="slot-card">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong style="font-size:14px;">${esc(slot.slotTitle)}</strong>
                  <span class="tag gray">베스트 픽 선택</span>
                </div>
                <p style="margin:4px 0 0;font-size:12px;color:var(--muted);">💡 ${esc(slot.teamNote)}</p>
                <div class="slot-opts">
                  ${slot.options.map(o => `
                    <button class="slot-opt ${selId === o.id ? "active" : ""}" data-slot="${esc(slot.slotId)}" data-opt="${esc(o.id)}">
                      ${selId === o.id ? "✓ " : ""}${esc(o.label)}
                    </button>
                  `).join("")}
                </div>
              </div>
            `;
          }).join("")}
        </div>

        <div class="master-preview-sticky">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <strong>📱 조립된 마스터 페이지 연속 프리뷰 (${pickedList.length}구간)</strong>
            <span class="tag green">실시간 조합</span>
          </div>
          <div class="master-stack">
            ${pickedList.map(({ slot, opt }) => `
              <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;margin:8px 0 3px;">
                <b>${esc(slot.slotTitle)} — <span style="color:var(--coral-dark);">${esc(opt.author)}</span></b>
                <a href="${esc(opt.nodeUrl)}" target="_blank" rel="noopener" style="color:var(--blue);text-decoration:none;">피그마 노드 ↗</a>
              </div>
              <img src="${esc(opt.img)}" alt="${esc(opt.label)}" onclick="zoomImage('${esc(opt.img)}', '${esc(slot.slotTitle + " - " + opt.label)}')" />
            `).join("")}
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll("[data-slot]").forEach(b => {
      b.onclick = () => {
        requireUnlock(() => {
          state.masterSelections[b.dataset.slot] = b.dataset.opt;
          addLog(`마스터 페이지 조합 변경: ${b.dataset.slot} → ${b.dataset.opt}`);
          persistState(true);
          renderMaster(root);
        });
      };
    });

    document.getElementById("copyMasterSpecBtn").onclick = () => {
      const lines = [
        "[복정제형 코지비트 마케팅 1팀 · 본사 시니어 디자이너 마스터 페이지 요청안]",
        "피그마 원본 파일: https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho",
        ""
      ];
      pickedList.forEach(({ slot, opt }, idx) => {
        lines.push(`${idx + 1}. ${slot.slotTitle}`);
        lines.push(`   - 채택 시안: ${opt.label} (${opt.author})`);
        lines.push(`   - 피그마 위치: ${opt.nodeUrl}`);
      });
      navigator.clipboard.writeText(lines.join("\n")).then(() => {
        showToast("📋 마스터 페이지 명세서가 클립보드에 복사되었습니다!");
      });
    };
  }

  /* 4. THUMBNAIL SIMULATOR & A/B FUNNEL */
  function renderThumbs(root) {
    const selected = SEED.thumbnails.find(t => t.id === ui.thumbSelectedId) || SEED.thumbnails[0];
    const renderThumbBox = (t, sizePx) => {
      const data = t.id === "custom_live" ? ui.customThumb : t;
      if (!t.isCustomCard && t.id !== "custom_live") {
        return `<div class="thumb-render" style="${sizePx ? `width:${sizePx}px;height:${sizePx}px;` : ""}"><img class="bg" src="${esc(data.bgImg)}" alt="${esc(data.headline)}" style="object-fit:contain;background:#fff;" /></div>`;
      }
      return `
        <div class="thumb-render" style="${sizePx ? `width:${sizePx}px;height:${sizePx}px;` : ""}">
          <img class="bg" src="${esc(data.bgImg)}" alt="${esc(data.headline)}" />
          <span class="t-badge" style="${sizePx && sizePx < 160 ? "font-size:9px;padding:2px 6px;top:6px;left:6px;" : ""}">${esc(data.badgeText)}</span>
          <div class="overlay" style="${sizePx && sizePx < 160 ? "padding:8px;" : ""}">
            <h4 style="${sizePx && sizePx < 160 ? "font-size:11.5px;margin-bottom:2px;" : ""}">${esc(data.headline)}</h4>
            <p style="${sizePx && sizePx < 160 ? "font-size:9px;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden;" : ""}">${esc(data.subcopy)}</p>
          </div>
        </div>
      `;
    };

    const activeThumbObj = ui.thumbSelectedId === "custom_live"
      ? { id: "custom_live", name: "✨ 직접 조합한 커스텀 썸네일", isCustomCard: true, ...ui.customThumb }
      : selected;

    root.innerHTML = `
      <div class="sim-layout" style="margin-bottom:20px;">
        <div class="card">
          <h3 style="margin:0 0 10px;">1️⃣ 썸네일 시안 선택 또는 직접 조합</h3>
          <div style="display:grid;gap:7px;margin-bottom:16px;">
            ${SEED.thumbnails.map(t => `
              <button class="slot-opt ${ui.thumbSelectedId === t.id ? "active" : ""}" data-thid="${esc(t.id)}" style="text-align:left;">
                <div>${esc(t.name)}</div>
                <div style="font-size:11px;font-weight:400;color:var(--muted);">${esc(t.target)} · ${esc(t.hookType)}</div>
              </button>
            `).join("")}
            <button class="slot-opt ${ui.thumbSelectedId === "custom_live" ? "active" : ""}" data-thid="custom_live" style="text-align:left;">
              ✨ 직접 카피·사진 바꿔서 테스트하기 (라이브 메이커)
            </button>
          </div>

          <div style="padding-top:12px;border-top:1px solid var(--line);">
            <strong style="font-size:12.5px;display:block;margin-bottom:8px;">✏️ 라이브 카피 · 사진 실험기</strong>
            <div style="display:grid;gap:8px;">
              <input class="inp" id="ctBadge" value="${esc(ui.customThumb.badgeText)}" placeholder="상단 뱃지 (예: ★ 4.78 리얼후기)" />
              <input class="inp" id="ctHead" value="${esc(ui.customThumb.headline)}" placeholder="메인 후킹 카피" />
              <input class="inp" id="ctSub" value="${esc(ui.customThumb.subcopy)}" placeholder="보조 설명 한 줄" />
              <select class="inp" id="ctBg">
                <option value="./attach_arm.jpg" ${ui.customThumb.bgImg.includes("attach_arm") ? "selected" : ""}>팔 부착 실사 (살몬 핑크)</option>
                <option value="./attach_shoulder.jpg" ${ui.customThumb.bgImg.includes("attach_shoulder") ? "selected" : ""}>어깨 부착 실사 (직장인 타깃)</option>
                <option value="./attach_calf.jpg" ${ui.customThumb.bgImg.includes("attach_calf") ? "selected" : ""}>종아리 부착 실사 (러너 타깃)</option>
                <option value="./buy_colors.jpg" ${ui.customThumb.bgImg.includes("buy_colors") ? "selected" : ""}>핑크 + 그린 투톤 제품컷</option>
                <option value="./pain_office.jpg" ${ui.customThumb.bgImg.includes("pain_office") ? "selected" : ""}>사무실 어깨 뻐근함 공감컷</option>
              </select>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <h3>2️⃣ 실제 고객 유입 화면 시뮬레이션</h3>
            <div style="display:flex;gap:6px;">
              <button class="btn btn-sm ${ui.thumbFeedMode === "naver" ? "btn-primary" : ""}" data-fmode="naver">🟢 네이버 쇼핑 검색창 (경쟁사 옆)</button>
              <button class="btn btn-sm ${ui.thumbFeedMode === "insta" ? "btn-primary" : ""}" data-fmode="insta">📸 인스타그램 스폰서드 광고</button>
            </div>
          </div>

          ${ui.thumbFeedMode === "naver" ? `
            <div class="naver-feed">
              <div class="naver-searchbar">
                <span>🔍 저주파 마사지기</span>
                <span style="color:#03C75A;">네이버쇼핑</span>
              </div>
              <div class="naver-item">
                <div style="width:126px;height:126px;border-radius:10px;background:#F1F3F5;display:grid;place-items:center;color:#868E96;font-size:12px;font-weight:700;text-align:center;padding:8px;">[경쟁사 A]<br/>클럭 미니 마사지기S</div>
                <div>
                  <div style="font-size:11.5px;color:var(--muted);">클럭 공식스토어</div>
                  <div style="font-weight:600;margin:2px 0;">클럭 미니 마사지기S 무선 저주파 패드</div>
                  <div style="font-weight:800;font-size:15px;">59,000원</div>
                  <div style="font-size:11.5px;color:#F59E0B;">★ 4.75 <span style="color:var(--muted);">· 리뷰 9,999+</span></div>
                </div>
              </div>

              <div class="naver-item ours">
                ${renderThumbBox(activeThumbObj, 126)}
                <div>
                  <span class="tag" style="margin-bottom:3px;">우리 시안 미리보기</span>
                  <div style="font-size:11.5px;color:var(--muted);">코지마 공식 브랜드스토어</div>
                  <div style="font-weight:700;margin:2px 0;">[코지마] 코지비트 스마트 터치 무선 EMS 저주파 마사지기</div>
                  <div style="font-weight:800;font-size:15.5px;"><span style="color:var(--coral);">49%</span> 100,000원 <s style="font-size:11.5px;color:var(--muted);font-weight:400;">198,000원</s></div>
                  <div style="font-size:11.5px;color:#F59E0B;">★ 4.78 <span style="color:var(--muted);">· 리뷰 261 · 오늘출고 무료배송</span></div>
                </div>
              </div>

              <div class="naver-item" style="border-bottom:0;">
                <div style="width:126px;height:126px;border-radius:10px;background:#F1F3F5;display:grid;place-items:center;color:#868E96;font-size:12px;font-weight:700;text-align:center;padding:8px;">[경쟁사 B]<br/>닥터웰 듀얼 저주파</div>
                <div>
                  <div style="font-size:11.5px;color:var(--muted);">닥터웰 헬스케어</div>
                  <div style="font-weight:600;margin:2px 0;">닥터웰 유선/무선 저주파 마사지기 DR-470</div>
                  <div style="font-weight:800;font-size:15px;">48,900원</div>
                  <div style="font-size:11.5px;color:#F59E0B;">★ 4.68 <span style="color:var(--muted);">· 리뷰 1,420</span></div>
                </div>
              </div>
            </div>
          ` : `
            <div class="insta-feed">
              <div class="insta-head">
                <div style="width:32px;height:32px;border-radius:50%;background:var(--coral);color:#fff;display:grid;place-items:center;font-weight:800;font-size:11px;">CZ</div>
                <div>
                  <strong style="display:block;line-height:1.2;">cozyma_official</strong>
                  <span style="font-size:11px;color:var(--muted);">Sponsored · 광고</span>
                </div>
              </div>
              <div style="padding:0 12px;">
                ${renderThumbBox(activeThumbObj, 0)}
              </div>
              <div class="insta-cta" style="margin-top:10px;">
                <span>지금 15분 무료배송 혜택 보기</span>
                <a href="./bridge.html?variant=master&amp;utm_source=instagram&amp;thumb=${esc(activeThumbObj.id)}&amp;preview=1" target="_blank" rel="noopener" style="color:var(--blue);text-decoration:none;">더 알아보기 (중계페이지 이동) ›</a>
              </div>
              <div style="padding:12px 14px;font-size:12.5px;">
                <b>cozyma_official</b> ${esc(activeThumbObj.headline)} — ${esc(activeThumbObj.subcopy)} #코지마 #코지비트 #무선저주파마사지기
              </div>
            </div>
          `}
        </div>
      </div>

      <div class="card" style="margin-bottom:20px;border-color:#BFDBFE;background:#F8FAFC;">
        <div class="card-head">
          <div>
            <h2>📡 GA4 (<code>G-M5NJC0P4W8</code>) · GTM (<code>GTM-MKG49CLL</code>) 실시간 퍼널 실측 보드</h2>
            <span style="font-size:12px;color:var(--muted);">피그마 원본 100% 그대로 뜨는 중계페이지에서 발생하는 유입 · 10초 체류 · 구간 스크롤 · CTA 클릭을 GA4와 이 대시보드에 동시에 실시간 집계합니다.</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <a class="btn btn-sm btn-primary" href="./bridge.html?variant=master&amp;utm_source=insta_ad&amp;preview=1" target="_blank" rel="noopener">🚀 마스터 중계페이지 열기 ↗</a>
            <a class="btn btn-sm" href="./bridge.html?variant=v3_joint&amp;utm_source=naver_ad&amp;preview=1" target="_blank" rel="noopener">🚀 공동 V3 중계 열기 ↗</a>
            <a class="btn btn-sm" href="./bridge.html?variant=eunhye_a04&amp;utm_source=insta_ad&amp;preview=1" target="_blank" rel="noopener">🚀 은혜안 중계 열기 ↗</a>
            <button class="btn btn-sm" id="refreshFunnelBtn">🔄 실시간 새로고침</button>
            <button class="btn btn-sm" id="openGa4ApiModalBtn">🔑 GA4 Data API 연결</button>
          </div>
        </div>
        <div id="liveFunnelBox" style="min-height:80px;">실시간 이벤트 데이터를 불러오는 중...</div>
      </div>

      <div class="card">
        <div class="card-head">
          <h2>🧪 1팀 A/B 테스트 5회 설계 &amp; GA4 실측 성적표</h2>
          <span style="font-size:12px;color:var(--muted);">편집 잠금 해제 후 GA4 실측치(10초 체류 · 스크롤 · CTA 클릭률)를 바로 입력·저장할 수 있습니다</span>
        </div>
        <table class="data-table">
          <thead>
            <tr><th>회차</th><th>테스트 가설 · 비교 변수</th><th>유입 매체 → 랜딩</th><th>10초 체류율</th><th>스크롤 50%+</th><th>구매 CTA 클릭률</th><th>비고</th></tr>
          </thead>
          <tbody>
            ${state.abTests.map((ab, idx) => `
              <tr>
                <td><b>${esc(ab.round)}</b></td>
                <td><input class="inp ab-inp" data-idx="${idx}" data-key="variable" value="${esc(ab.variable)}" ${ui.unlocked ? "" : "readonly"} /></td>
                <td><input class="inp ab-inp" data-idx="${idx}" data-key="channel" value="${esc(ab.channel)}" ${ui.unlocked ? "" : "readonly"} style="min-width:130px;" /></td>
                <td><input class="inp ab-inp" data-idx="${idx}" data-key="stay10s" value="${esc(ab.stay10s)}" ${ui.unlocked ? "" : "readonly"} style="width:76px;text-align:center;" /></td>
                <td><input class="inp ab-inp" data-idx="${idx}" data-key="scrollDepth" value="${esc(ab.scrollDepth)}" ${ui.unlocked ? "" : "readonly"} style="width:76px;text-align:center;" /></td>
                <td><input class="inp ab-inp" data-idx="${idx}" data-key="ctaRate" value="${esc(ab.ctaRate)}" ${ui.unlocked ? "" : "readonly"} style="width:76px;text-align:center;" /></td>
                <td><input class="inp ab-inp" data-idx="${idx}" data-key="memo" value="${esc(ab.memo)}" ${ui.unlocked ? "" : "readonly"} /></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;

    root.querySelectorAll("[data-thid]").forEach(b => {
      b.onclick = () => {
        ui.thumbSelectedId = b.dataset.thid;
        const found = SEED.thumbnails.find(x => x.id === ui.thumbSelectedId);
        if (found && found.isCustomCard) {
          ui.customThumb = { badgeText: found.badgeText, headline: found.headline, subcopy: found.subcopy, bgImg: found.bgImg };
        }
        renderThumbs(root);
      };
    });
    root.querySelectorAll("[data-fmode]").forEach(b => {
      b.onclick = () => { ui.thumbFeedMode = b.dataset.fmode; renderThumbs(root); };
    });

    const syncLive = () => {
      ui.thumbSelectedId = "custom_live";
      ui.customThumb.badgeText = document.getElementById("ctBadge").value;
      ui.customThumb.headline = document.getElementById("ctHead").value;
      ui.customThumb.subcopy = document.getElementById("ctSub").value;
      ui.customThumb.bgImg = document.getElementById("ctBg").value;
      renderThumbs(root);
    };
    ["ctBadge", "ctHead", "ctSub", "ctBg"].forEach(id => {
      document.getElementById(id).onchange = syncLive;
    });

    root.querySelectorAll(".ab-inp").forEach(inp => {
      inp.onclick = () => { if (!ui.unlocked) requireUnlock(() => renderThumbs(root)); };
      inp.onchange = () => {
        const idx = Number(inp.dataset.idx);
        const key = inp.dataset.key;
        state.abTests[idx][key] = inp.value;
        addLog(`A/B 테스트 ${state.abTests[idx].round} ${key} 업데이트`);
        persistState(true);
      };
    });

    async function loadLiveFunnel() {
      const box = document.getElementById("liveFunnelBox");
      if (!box) return;
      try {
        const [evRes, gaRes] = await Promise.all([
          fetch("/api/events", { cache: "no-store" }),
          fetch("/api/ga4", { cache: "no-store" }).catch(() => null)
        ]);
        const evData = await evRes.json();
        const gaData = gaRes && gaRes.ok ? await gaRes.json() : { configured: false };
        const summary = evData.summary || [];

        let gaBanner = "";
        if (gaData.configured && gaData.ok) {
          gaBanner = `<div style="margin-bottom:10px;padding:9px 12px;background:var(--green-soft);color:#166534;border-radius:9px;font-size:12.3px;">
            ✅ <b>구글 GA4 공식 Data API 연결됨 (Property: ${esc(gaData.propertyId)})</b> — 최근 7일 GA4 서버 집계: ${(gaData.rows || []).map(r => `${esc(r.eventName)} ${r.eventCount}회`).join(" · ") || "집계 대기 중"}
          </div>`;
        } else if (gaData.configured && !gaData.ok) {
          gaBanner = `<div style="margin-bottom:10px;padding:9px 12px;background:var(--amber-soft);color:#92400E;border-radius:9px;font-size:12.3px;">
            ⚠️ GA4 Data API 오류 (${esc(gaData.propertyId)}): ${esc(gaData.error)}
          </div>`;
        }

        if (summary.length === 0) {
          box.innerHTML = gaBanner + `
            <div style="padding:18px;background:#fff;border:1px dashed #CBD5E1;border-radius:10px;text-align:center;color:var(--muted);">
              아직 기록된 중계페이지 방문 이벤트가 없습니다. 우측 상단 <b>[🚀 마스터 중계페이지 열기 ↗]</b> 버튼을 눌러 스크롤·CTA 클릭을 테스트한 뒤 <b>[🔄 실시간 새로고침]</b>을 눌러보세요!
            </div>`;
          return;
        }

        box.innerHTML = gaBanner + `
          <div style="background:#fff;border:1px solid var(--line);border-radius:11px;padding:12px;margin-bottom:12px;">
            <table class="data-table">
              <thead>
                <tr><th>중계 시안 (variant)</th><th>총 유입 세션</th><th>10초 이상 체류</th><th>10초 이탈률</th><th>구매 CTA 클릭자 (클릭률)</th><th>총 CTA 클릭 수</th><th>구간별 스크롤 도달률</th></tr>
              </thead>
              <tbody>
                ${summary.map(s => `
                  <tr>
                    <td><span class="tag">${esc(s.variant)}</span></td>
                    <td><b>${s.visitors}명</b></td>
                    <td>${s.engaged10s}명 (${s.stay10sRate}%)</td>
                    <td>${s.bounce10sRate}%</td>
                    <td><b style="color:var(--coral-dark);">${s.ctaUniqueUsers}명 (${s.ctaRate}%)</b></td>
                    <td>${s.ctaClicks}회 <span style="font-size:11px;color:var(--muted);">(${Object.entries(s.ctas || {}).map(([k, v]) => `${k}:${v}`).join(", ")})</span></td>
                    <td style="min-width:240px;">
                      ${(s.sections || []).map(sec => `
                        <div style="display:flex;align-items:center;gap:6px;font-size:11.2px;margin-bottom:3px;">
                          <span style="width:110px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${esc(sec.name)}">${esc(sec.name)}</span>
                          <div class="progress-track" style="flex:1;height:6px;"><div class="progress-fill" style="width:${sec.rate}%;background:#2563EB;"></div></div>
                          <b>${sec.rate}%</b>
                        </div>
                      `).join("")}
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.8px;color:var(--muted);">
            <span>총 누적 이벤트: <b>${evData.totalEvents}건</b> · 최근 발화: ${(evData.recent || []).slice(0, 4).map(e => `${e.event}(${e.section_id || e.cta_id || e.variant})`).join(" → ")}</span>
            <button class="btn btn-sm" id="resetEventsBtn">테스트 기록 초기화</button>
          </div>
        `;
        const resetBtn = document.getElementById("resetEventsBtn");
        if (resetBtn) {
          resetBtn.onclick = () => requireUnlock(async () => {
            await fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "reset" }) });
            showToast("🧹 중계페이지 테스트 이벤트 기록을 초기화했습니다");
            loadLiveFunnel();
          });
        }
      } catch (e) {
        box.innerHTML = `<p style="color:var(--red);">이벤트 조회 실패: ${esc(e.message)}</p>`;
      }
    }

    document.getElementById("refreshFunnelBtn").onclick = loadLiveFunnel;
    document.getElementById("openGa4ApiModalBtn").onclick = () => {
      openModal(`
        <h3 style="margin:0 0 6px;">🔑 Google Analytics 4 공식 Data API 연결 (선택)</h3>
        <p style="margin:0 0 12px;font-size:12.5px;color:var(--muted);">
          이미 모든 중계페이지는 GA4(<code>G-M5NJC0P4W8</code>)로 실시간 전송 중이며, 자체 실시간 보드는 키 없이도 즉시 작동합니다.<br/>
          구글 GA4 서버의 공식 7일 리포트 수치까지 직접 불러오려면 아래 2가지를 입력해 주세요. (GA4 관리 → 속성 액세스 관리에 서비스 계정 이메일을 ‘뷰어’로 초대 필수)
        </p>
        <div style="display:grid;gap:10px;min-width:420px;">
          <input class="inp" id="gaPropInp" placeholder="GA4 속성 ID 숫자만 (예: 472819301 — GA4 관리 > 속성 세부정보)" />
          <textarea class="inp" id="gaJsonInp" rows="6" placeholder='Google Cloud 서비스 계정 JSON 키 원문 전체 붙여넣기 ({"type":"service_account", ...})'></textarea>
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button class="btn" onclick="document.getElementById('modalBackdrop').classList.remove('open')">닫기</button>
            <button class="btn btn-primary" id="saveGa4CfgBtn">연결 및 조회 테스트</button>
          </div>
        </div>
      `);
      document.getElementById("saveGa4CfgBtn").onclick = async () => {
        const propertyId = document.getElementById("gaPropInp").value.trim();
        const serviceAccountJson = document.getElementById("gaJsonInp").value.trim();
        const r = await fetch("/api/ga4", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ propertyId, serviceAccountJson })
        });
        const j = await r.json();
        if (!r.ok || !j.ok) return showToast("❌ " + (j.error || "설정 오류"));
        closeModal();
        showToast("✅ GA4 Data API 키가 저장되었습니다!");
        loadLiveFunnel();
      };
    };

    loadLiveFunnel();
  }

  /* 5. REVIEWS 261 & DIAGNOSIS 30 */
  function renderReviews(root) {
    const allTags = ["전체", "강도·시원함", "워치·디자인", "러닝·운동회복", "직장인·어깨", "부모님·선물", "가벼움·무선편의", "겔패드·접착", "아쉬움·불만VOC"];
    const q = ui.revQuery.trim().toLowerCase();
    const list = reviewsData.filter(r => {
      if (ui.revTag !== "전체" && !(r.tags || []).includes(ui.revTag)) return false;
      if (ui.revPhotoOnly && !r.hasPhoto) return false;
      if (q && !r.text.toLowerCase().includes(q) && !r.author.toLowerCase().includes(q)) return false;
      return true;
    });

    const avgRating = reviewsData.length
      ? (reviewsData.reduce((s, r) => s + r.rating, 0) / reviewsData.length).toFixed(2)
      : "4.78";

    root.innerHTML = `
      <div class="filter-bar" style="margin-bottom:16px;">
        <button class="btn ${ui.revTab === "reviews" ? "btn-primary" : ""}" id="tabRevBtn">💬 실구매 리뷰 원본 검색기 (${reviewsData.length}건 · 평균 ★${avgRating})</button>
        <button class="btn ${ui.revTab === "diag" ? "btn-primary" : ""}" id="tabDiagBtn">🔍 핵심 부족점 진단 &amp; 반품 VOC 대응표 (${state.diagnoses.length}개 핵심축)</button>
      </div>

      ${ui.revTab === "reviews" ? `
        <div class="card" style="margin-bottom:16px;">
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
            <input class="inp" id="revSearchInp" placeholder="키워드 검색 (예: 워치, 1단계, 선물, 사무실, 종아리, 패드, 부모님...)" value="${esc(ui.revQuery)}" style="max-width:440px;" />
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;cursor:pointer;">
              <input type="checkbox" id="revPhotoChk" ${ui.revPhotoOnly ? "checked" : ""} /> 포토/영상 리뷰만 보기
            </label>
            <span style="margin-left:auto;font-weight:700;color:var(--coral-dark);">검색 결과: ${list.length}건</span>
          </div>
          <div class="filter-bar" style="margin:0;">
            ${allTags.map(tag => {
              const cnt = tag === "전체" ? reviewsData.length : reviewsData.filter(r => (r.tags || []).includes(tag)).length;
              return `<button class="chip ${ui.revTag === tag ? "active" : ""}" data-rtag="${esc(tag)}">${esc(tag)} (${cnt})</button>`;
            }).join("")}
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px;">
          ${list.slice(0, 60).map(r => `
            <div class="card" style="padding:14px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <div>
                  <span style="color:#F59E0B;font-weight:800;">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)} ${r.rating}</span>
                  <span style="font-size:12px;color:var(--muted);margin-left:6px;">#${r.no} · ${esc(r.author)} · ${esc(r.date)}</span>
                </div>
                <button class="btn btn-sm" data-copyrev="${esc(r.no)}">카피 인용 복사</button>
              </div>
              <p style="margin:0 0 8px;font-size:13.2px;white-space:pre-line;">${esc(r.text.replace(/애플/g, "○○"))}</p>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                ${(r.tags || []).map(t => `<span class="tag gray">${esc(t)}</span>`).join("")}
                ${r.hasPhoto ? `<span class="tag blue">📷 포토</span>` : ""}
              </div>
            </div>
          `).join("")}
        </div>
        ${list.length > 60 ? `<p style="text-align:center;color:var(--muted);margin-top:14px;">상위 60건을 표시 중입니다. 검색어나 태그로 더 좁혀보세요! (전체 ${list.length}건 일치)</p>` : ""}
      ` : `
        <div class="card">
          <div class="card-head">
            <h2>🔍 상세페이지 핵심 부족점 진단 &amp; 시안 반영 현황</h2>
            <a class="btn btn-sm" href="https://cozybeat-1team.vercel.app/#sianlog" target="_blank" rel="noopener">정훈님 전체 30건 원문 보기 ↗</a>
          </div>
          <table class="data-table">
            <thead><tr><th>영역</th><th>기존 상세페이지 병목 · 문제점</th><th>1팀 시안 해결 액션</th><th>담당</th><th>상태</th></tr></thead>
            <tbody>
              ${state.diagnoses.map(d => `
                <tr>
                  <td><b>${esc(d.cat)}</b></td>
                  <td>${esc(d.issue)}</td>
                  <td>${esc(d.action)}</td>
                  <td>${esc(d.owner)}</td>
                  <td><span class="tag green">${esc(d.status)}</span></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `}
    `;

    document.getElementById("tabRevBtn").onclick = () => { ui.revTab = "reviews"; renderReviews(root); };
    document.getElementById("tabDiagBtn").onclick = () => { ui.revTab = "diag"; renderReviews(root); };

    if (ui.revTab === "reviews") {
      const sInp = document.getElementById("revSearchInp");
      sInp.oninput = () => {
        ui.revQuery = sInp.value;
        const pos = sInp.selectionStart;
        renderReviews(root);
        const nextInp = document.getElementById("revSearchInp");
        nextInp.focus();
        nextInp.setSelectionRange(pos, pos);
      };
      document.getElementById("revPhotoChk").onchange = e => {
        ui.revPhotoOnly = e.target.checked;
        renderReviews(root);
      };
      root.querySelectorAll("[data-rtag]").forEach(b => {
        b.onclick = () => { ui.revTag = b.dataset.rtag; renderReviews(root); };
      });
      root.querySelectorAll("[data-copyrev]").forEach(b => {
        b.onclick = () => {
          const item = reviewsData.find(x => String(x.no) === b.dataset.copyrev);
          if (!item) return;
          const masked = item.text.replace(/애플/g, "○○").replace(/\s+/g, " ").trim();
          const quote = `★★★★★ "${masked}" (${item.author} · ${item.date})`;
          navigator.clipboard.writeText(quote).then(() => showToast("📋 상표 마스킹된 리뷰 인용문이 복사되었습니다!"));
        };
      });
    }
  }

  /* 6. EMS COMPLIANCE & GLOBAL GUIDANCE */
  function renderCompliance(root) {
    const text = ui.complianceInput;
    const hits = [];
    let highlighted = esc(text);

    SEED.complianceRules.forEach(rule => {
      const re = new RegExp(rule.pattern, "gi");
      const matches = text.match(re);
      if (matches && matches.length > 0) {
        hits.push({ ...rule, matched: [...new Set(matches)].join(", ") });
        highlighted = highlighted.replace(new RegExp(rule.pattern, "gi"), m =>
          `<span class="${rule.level === "danger" ? "hl-danger" : "hl-warn"}">${m}</span>`
        );
      }
    });

    const dangerCount = hits.filter(h => h.level === "danger").length;
    const warnCount = hits.filter(h => h.level === "warn").length;

    root.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <h2>🛡️ 상세페이지 · 썸네일 카피 실시간 심의 검수</h2>
            <button class="btn btn-sm" id="clearCompBtn">비우기</button>
          </div>
          <p style="margin:0 0 8px;font-size:12.3px;color:var(--muted);">검수할 시안 문구나 리뷰 인용문을 붙여넣으면 본사 금지 표현(의료기기 오인)과 주의 표현(상표·쿠폰가·스펙)을 즉시 잡아냅니다.</p>
          <textarea class="inp" id="compTextarea" rows="7" placeholder="여기에 카피나 상세페이지 텍스트를 붙여넣으세요...">${esc(text)}</textarea>

          <div style="margin-top:14px;padding:13px;background:#FAF8F6;border:1px solid var(--line);border-radius:10px;">
            <div style="font-size:12px;font-weight:700;color:var(--muted);margin-bottom:6px;">하이라이트 미리보기</div>
            <div style="line-height:1.7;">${highlighted || '<span style="color:var(--muted);">텍스트를 입력하면 결과가 표시됩니다.</span>'}</div>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <h2>검수 결과 리포트</h2>
            <div>
              <span class="tag" style="background:var(--red-soft);color:var(--red);">금지 ${dangerCount}건</span>
              <span class="tag amber" style="margin-left:4px;">주의 ${warnCount}건</span>
            </div>
          </div>
          ${hits.length === 0 ? `
            <div style="padding:28px 16px;text-align:center;background:var(--green-soft);color:#166534;border-radius:12px;font-weight:700;">
              ✅ 검출된 심의 금지어·주의어가 없습니다! 안전하게 사용 가능한 문구입니다.
            </div>
          ` : hits.map(h => `
            <div style="padding:11px 13px;border-left:4px solid ${h.level === "danger" ? "var(--red)" : "var(--amber)"};background:#FAF9F7;border-radius:8px;margin-bottom:10px;">
              <div>
                <span class="tag ${h.level === "danger" ? "" : "amber"}">${h.level === "danger" ? "🔴 절대 금지" : "🟠 확인/주의"}</span>
                <strong style="margin-left:6px;">검출 단어: “${esc(h.matched)}”</strong>
              </div>
              <div style="font-size:12.3px;color:var(--muted);margin:4px 0;">사유: ${esc(h.reason)}</div>
              <div style="font-size:12.5px;color:#166534;font-weight:600;">👉 권장 대체 표현: ${esc(h.replace)}</div>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <h2>🌏 [12/26 통합 미팅 액션] 국내(1·2팀) × 글로벌(5·6팀) 통합 EMS 가이던스 체크리스트</h2>
          <span class="tag blue">~12/31 공동 도출</span>
        </div>
        ${state.globalChecklist.map((item, idx) => `
          <label class="task-row" style="cursor:pointer;">
            <input type="checkbox" class="gc-chk" data-gidx="${idx}" ${item.done ? "checked" : ""} style="width:16px;height:16px;" />
            <span class="task-title" style="${item.done ? "color:var(--muted);" : ""}">${esc(item.text)}</span>
          </label>
        `).join("")}
      </div>
    `;

    const ta = document.getElementById("compTextarea");
    ta.oninput = () => {
      ui.complianceInput = ta.value;
      const pos = ta.selectionStart;
      renderCompliance(root);
      const nextTa = document.getElementById("compTextarea");
      nextTa.focus();
      nextTa.setSelectionRange(pos, pos);
    };
    document.getElementById("clearCompBtn").onclick = () => {
      ui.complianceInput = "";
      renderCompliance(root);
    };
    root.querySelectorAll(".gc-chk").forEach(chk => {
      chk.onchange = () => {
        const idx = Number(chk.dataset.gidx);
        if (!ui.unlocked) {
          chk.checked = !chk.checked;
          requireUnlock(() => {
            state.globalChecklist[idx].done = !state.globalChecklist[idx].done;
            addLog(`글로벌 EMS 가이던스 체크리스트 업데이트 (#${idx + 1})`);
            persistState(false);
            renderCompliance(root);
          });
          return;
        }
        state.globalChecklist[idx].done = chk.checked;
        addLog(`글로벌 EMS 가이던스 체크리스트 업데이트 (#${idx + 1})`);
        persistState(false);
        renderCompliance(root);
      };
    });
  }

  /* 7. KPI & MEETINGS ARCHIVE */
  function renderKpi(root) {
    root.innerHTML = `
      <div class="card" style="margin-bottom:18px;">
        <div class="card-head">
          <h2>📊 마케팅 1팀 누적 KPI 진척도 (노션 기준 · 직접 수정 가능)</h2>
          <span style="font-size:12px;color:var(--muted);">🔓 잠금 해제 후 현재값·달성률(%)·증거 링크를 수정하면 서버에 저장됩니다</span>
        </div>
        <table class="data-table">
          <thead>
            <tr><th>구분</th><th>KPI 항목</th><th>현재 / 목표</th><th style="width:170px;">진행률 (%)</th><th>이번 주 집중 목표</th><th>증거 링크</th></tr>
          </thead>
          <tbody>
            ${state.kpis.map((k, idx) => `
              <tr>
                <td><span class="tag ${k.type === "기본" ? "" : "blue"}">${esc(k.type)}</span></td>
                <td><b>${esc(k.name)}</b><div style="font-size:11px;color:var(--muted);">${esc(k.note)}</div></td>
                <td>
                  <div style="display:flex;align-items:center;gap:4px;">
                    <input class="inp kpi-inp" data-kidx="${idx}" data-kfield="current" value="${esc(k.current)}" ${ui.unlocked ? "" : "readonly"} style="width:62px;padding:5px 7px;text-align:right;font-weight:700;" />
                    <span style="font-size:12px;color:var(--muted);">/ ${esc(k.target)} ${esc(k.unit)}</span>
                  </div>
                </td>
                <td>
                  <div style="display:flex;align-items:center;gap:8px;">
                    <div class="progress-track" style="flex:1;"><div class="progress-fill" style="width:${Math.min(100, Math.max(0, Number(k.progress)))}%;"></div></div>
                    <input class="inp kpi-inp" data-kidx="${idx}" data-kfield="progress" type="number" min="0" max="100" value="${esc(k.progress)}" ${ui.unlocked ? "" : "readonly"} style="width:56px;padding:4px 6px;text-align:center;" />
                  </div>
                </td>
                <td style="font-size:12.2px;">${esc(k.weekGoal)}</td>
                <td>
                  <div style="display:flex;gap:4px;">
                    <input class="inp kpi-inp" data-kidx="${idx}" data-kfield="evidence" value="${esc(k.evidence)}" placeholder="Vercel/Figma URL" ${ui.unlocked ? "" : "readonly"} style="font-size:11.5px;padding:5px 7px;min-width:130px;" />
                    ${k.evidence ? `<a class="btn btn-sm" href="${esc(k.evidence)}" target="_blank" rel="noopener">↗</a>` : ""}
                  </div>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <h2>📝 주요 미팅 결정사항 &amp; 본사 공식 가이드 요약</h2>
          </div>
          ${SEED.meetings.map(m => `
            <div style="padding:13px;border:1px solid var(--line);border-radius:11px;margin-bottom:12px;background:#FAF9F7;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <span class="tag">${esc(m.date)}</span>
                <a class="btn btn-sm" href="${esc(m.link)}" target="_blank" rel="noopener">원문/자료 열기 ↗</a>
              </div>
              <strong style="display:block;margin:6px 0;font-size:13.8px;">${esc(m.title)}</strong>
              <ul style="margin:6px 0 0;padding-left:18px;font-size:12.5px;color:#3F3F46;">
                ${m.bullets.map(b => `<li style="margin-bottom:4px;">${esc(b)}</li>`).join("")}
              </ul>
            </div>
          `).join("")}
        </div>

        <div class="card">
          <div class="card-head">
            <h2>🕒 허브 변경 기록 (Activity Log)</h2>
            <button class="btn btn-sm" id="exportJsonBtn">백업 JSON 내려받기</button>
          </div>
          <div style="max-height:460px;overflow-y:auto;">
            ${state.logs.map(l => `
              <div style="padding:8px 10px;border-bottom:1px solid #F1EFEC;font-size:12.3px;">
                <span style="color:var(--muted);font-size:11.2px;">${esc(l.time)}</span> · <b>${esc(l.actor)}</b><br/>
                ${esc(l.msg)}
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll(".kpi-inp").forEach(inp => {
      inp.onclick = () => { if (!ui.unlocked) requireUnlock(() => renderKpi(root)); };
      inp.onchange = () => {
        const idx = Number(inp.dataset.kidx);
        const field = inp.dataset.kfield;
        state.kpis[idx][field] = field === "progress" ? Number(inp.value) : inp.value;
        addLog(`KPI 업데이트 (${state.kpis[idx].name}): ${field} → ${inp.value}`);
        persistState(true);
        renderKpi(root);
      };
    });

    document.getElementById("exportJsonBtn").onclick = () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "cozybeat-team1-hub-backup.json";
      a.click();
    };
  }

  /* INIT */
  async function init() {
    document.querySelectorAll(".nav-btn").forEach(btn => {
      btn.onclick = () => switchTab(btn.dataset.tab);
    });
    document.getElementById("lockBtn").onclick = () => {
      if (ui.unlocked) {
        ui.unlocked = false;
        sessionStorage.removeItem("t1_unlocked");
        updateLockBtn();
        renderView();
        showToast("🔒 읽기 전용 모드로 잠겼습니다");
      } else {
        requireUnlock(() => renderView());
      }
    };
    document.getElementById("saveAllBtn").onclick = () => {
      requireUnlock(() => persistState(false));
    };

    renderActors();
    updateLockBtn();

    try {
      const [revRes, notionRes] = await Promise.all([
        fetch("./reviews.json"),
        fetch("./notion_clean.json")
      ]);
      if (revRes.ok) reviewsData = await revRes.json();
      if (notionRes.ok) notionSeed = await notionRes.json();
    } catch {}

    state.tasks = (notionSeed.tasks || []).map(t => ({
      ...t,
      done: t.status === "완료" || (t.date && t.date < "2026-12-24")
    }));

    // Load saved state (server first, then localStorage fallback)
    let loaded = null;
    try {
      const sRes = await fetch("/api/state", { cache: "no-store" });
      if (sRes.ok) {
        const j = await sRes.json();
        if (j && j.state) loaded = j.state;
      }
    } catch {}
    if (!loaded) {
      try {
        const loc = localStorage.getItem("cozybeat_t1_hub_state");
        if (loc) loaded = JSON.parse(loc);
      } catch {}
    }
    if (loaded) {
      state = { ...state, ...loaded };
    }

    renderView();
  }

  init();
})();

