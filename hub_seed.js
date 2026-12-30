window.HUB_SEED = {
  teamPin: "0129",
  abBaseUrl: "https://cozybeat-v3-ab.vercel.app",
  ga4Id: "G-M5NJC0P4W8",
  gtmId: "GTM-MKG49CLL",
  figmaUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=1402-1955",
  notionUrl: "https://www.notion.so/434df026f1f981f38c8cd54b589144ed",
  defaultNotice: [
    "• 4주차 1차 A/B 테스트 배포 완료: A안(제품 장점 강조 /a) vs B안(80년 코지마 신뢰 강조 /b) · 팀 공용 GA4(G-M5NJC0P4W8)·GTM(GTM-MKG49CLL) 연동 완료",
    "• 12/30 팀 투표 선정 썸네일(1080×1440px): 장점 1(부장님은 모릅니다 → A안 매칭) + 신뢰 2(안마의자의 코지마 → B안 매칭)",
    "• 주의: 광고 시작 후 팀원이 링크를 확인할 때는 고객 데이터와 섞이지 않도록 뒤에 ?utm_source=team_test&debug=1 을 붙여 접속해 주세요!"
  ].join("\n"),
  members: [
    { id: "신정민", role: "🧭 팀장 · 일정과 결과물 · 소통 창구", color: "#2383E2" },
    { id: "이정훈", role: "✍️ 서기 · 회의록 · 진단 30건 · 자료 정리", color: "#6940A5" },
    { id: "김소영", role: "💰 총무 · 비용 관리 · 지출 품의 · 결과서", color: "#2B7A4B" },
    { id: "김은혜", role: "⏰ 리마인더 · 리뷰 300건 · 일정 · 중계/GA4", color: "#D44C47" }
  ],
  quickLinks: [
    { title: "4주차 A안 (제품 장점 강조 · 공식)", url: "https://cozybeat-v3-ab.vercel.app/a", note: "GA4 · GTM 실시간 연동 완료" },
    { title: "4주차 B안 (80년 코지마 신뢰 · 공식)", url: "https://cozybeat-v3-ab.vercel.app/b", note: "GA4 · GTM 실시간 연동 완료" },
    { title: "1팀 피그마 (시안 변화 과정 · 썸네일 6종)", url: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=1402-1955", note: "1080×1440 썸네일 및 A/B 원본" },
    { title: "본사 공식 에셋 드라이브 (4K 441컷)", url: "https://drive.google.com/drive/folders/1Wqu6eFjZWd4bxNnlrCSlyi7loIL5G0CA?usp=sharing", note: "모델컷_7은 미니 착용컷 혼용 주의" },
    { title: "12/31 중간발표 PD 방향 가이드", url: "https://filmep5-hub.vercel.app/midterm/cozybeat-1", note: "12/31(목) 14:00~16:00 ZEP 대강연장" },
    { title: "1팀 회의록 모음집 (Google Sheets)", url: "https://docs.google.com/spreadsheets/d/1eAfmTbtT04PVYe1woIGLQpbh_zI0-i1qagErUODNsVs/edit?usp=sharing", note: "서기 정리 · 자유/증빙 양식" },
    { title: "필메프 대시보드 (공통과제 · CFR)", url: "https://alivecommunity-g-teie.vercel.app/login", note: "1일 1형 · 타임트래커 · 데일리 기록 (23:59)" },
    { title: "지출증빙 · 품의서 시트", url: "https://docs.google.com/spreadsheets/d/1tKvHLPxkjcFU-LRtCzm9mT7oNi1832uTLcgQ8EszMgs/edit", note: "매주 화요일 10:00 마감" },
    { title: "코지마 네이버 브랜드스토어 (본품)", url: "https://brand.naver.com/cozyma/products/13446975574", note: "A/B 구매 CTA 도착 페이지" }
  ],
  kpis: [
    { id: "kpi_cvr", type: "기본", name: "구매 전환율", finalGoal: "1.3배 (적용 후 3주 ÷ 적용 전)", w2: "기준값 반영 · GA4 요청", w3: "중계 + GA4 준비", w4: "A/B 1차 · 본사 승인 접수", w5: "1차 적용 · 실측 시작", w6: "최종안 적용", w7: "3주 실측 마감", w8: "최종 성과 리포트", current: "0.05% (기준)", progress: 45 },
    { id: "kpi_diag", type: "기본", name: "부족점 진단 (건)", finalGoal: "30건", w2: "30", w3: "30", w4: "30", w5: "30", w6: "30", w7: "30", w8: "30", current: "30건", progress: 100 },
    { id: "kpi_rev", type: "기본", name: "리뷰·문의 분석 (건)", finalGoal: "300건", w2: "300", w3: "300", w4: "300", w5: "300", w6: "300", w7: "300", w8: "300", current: "373건", progress: 100 },
    { id: "kpi_asset", type: "기본", name: "개선 소재 (건)", finalGoal: "20건", w2: "5", w3: "12", w4: "20", w5: "20", w6: "20", w7: "20", w8: "20", current: "20건", progress: 100 },
    { id: "kpi_ab", type: "기본", name: "A/B 테스트 (회)", finalGoal: "5회", w2: "0", w3: "0 (이월)", w4: "1", w5: "3", w6: "4", w7: "5", w8: "5", current: "1회 배포완료", progress: 20 },
    { id: "kpi_stage", type: "기본", name: "시안 단계", finalGoal: "주 1시안", w2: "v1 배포", w3: "v2·개인4안", w4: "V3 A/B 확정 · 중간발표", w5: "1차 적용", w6: "최종안 적용", w7: "-", w8: "플레이북 · 최종발표", current: "4주차 A/B 배포", progress: 65 },
    { id: "kpi_survey", type: "1팀 확장", name: "고객 설문 (건)", finalGoal: "100건", w2: "0", w3: "25", w4: "50", w5: "75", w6: "100", w7: "100", w8: "100", current: "25건", progress: 25 },
    { id: "kpi_bounce", type: "1팀 확장", name: "접속 후 10초 이탈률", finalGoal: "35% 이하", w2: "65%", w3: "60%", w4: "55%", w5: "50%", w6: "45%", w7: "40%", w8: "35%", current: "GA4 실측 중", progress: 50 },
    { id: "kpi_scroll", type: "1팀 확장", name: "스크롤 도달률", finalGoal: "100%", w2: "15%", w3: "30%", w4: "40%", w5: "50%", w6: "70%", w7: "80%", w8: "100%", current: "GA4 실측 중", progress: 45 },
    { id: "kpi_cta", type: "1팀 확장", name: "구매 CTA 클릭률", finalGoal: "30%", w2: "5%", w3: "9%", w4: "18%", w5: "20%", w6: "25%", w7: "27%", w8: "30%", current: "GA4 실측 중", progress: 40 }
  ],
  officialDocs: [
    { id: "od_1230", title: "[4주차 공식 배포] 1차 A/B 테스트 (A안 강점 /a · B안 신뢰 /b) + GA4/GTM 연동", authors: ["김은혜", "1팀 전체"], week: "4주차", category: "A/B 배포", summary: "노션 4주차 누적 KPI(10초 이탈 55%·스크롤 40%·CTA 18%) 자동 계측 및 7개 구매 버튼 분리 추적 완료", status: "확정", date: "2026-12-30", link: "https://cozybeat-v3-ab.vercel.app/a" },
    { id: "od_1226", title: "[12/26 전체 통합 미팅] 1~6팀 + 본사 총괄 PM 회의록 · 클로바노트(47분)", authors: ["PD님 공유 기준 자료"], week: "3주차", category: "회의록", summary: "실매출 채택 확정 · 일부 공개 결제 상세페이지 개방 · 시니어 디자이너 마스터 페이지 1개 원칙", status: "확정", date: "2026-12-26", link: "https://clovanote.naver.com/s/iti7S4qQwseZ2iK2TzKMjZS" },
    { id: "od_1224", title: "[본사 공식 에셋 441컷] 코지마 4K 연출컷·누끼 드라이브", authors: ["PD님 공유 기준 자료"], week: "3주차", category: "PD님 공유 기준", summary: "본품·미니 441개 원본 · 모델컷_7은 미니 착용컷이므로 본품 사용 금지", status: "확정", date: "2026-12-24", link: "https://drive.google.com/drive/folders/1Wqu6eFjZWd4bxNnlrCSlyi7loIL5G0CA?usp=sharing" },
    { id: "od_1217", title: "[12/17 마포 본사 오프라인 미팅] 코지마 팀장님 · 최아라 디자이너 · PD님 피드백", authors: ["PD님 공유 기준 자료"], week: "2주차", category: "회의록", summary: "첫 화면 신체 부착 직관화 · 작은 글씨 확대 · 중간 CTA GA4 계측 · CS/불량 오인 방지 안내", status: "확정", date: "2026-12-17", link: "https://docs.google.com/spreadsheets/d/1eAfmTbtT04PVYe1woIGLQpbh_zI0-i1qagErUODNsVs/edit?usp=sharing" }
  ],
  thumbnails: [
    {
      id: "thumb_str1",
      selected: true,
      code: "장점 1 (선정)",
      title: "부장님은 모릅니다 · 저 지금 마사지 받는 중",
      author: "1팀 선정 (장점 대표)",
      matchVariant: "a",
      matchLabel: "A안 (/a · 제품 장점)",
      utmContent: "thumb_str1_stealth",
      img: "./th_str1.png",
      figmaNodeUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=1638-73",
      memo: "옷 속에서 티 안 나게 + 센 자극 반전 (리뷰 #174 반영해 ‘무소음’ 단어 배제) · 1080×1440px"
    },
    {
      id: "thumb_trust2",
      selected: true,
      code: "신뢰 2 (선정)",
      title: "안마의자의 코지마, 이번엔 붙입니다",
      author: "1팀 선정 (신뢰 대표)",
      matchVariant: "b",
      matchLabel: "B안 (/b · 80년 신뢰)",
      utmContent: "thumb_trust2_chair",
      img: "./th_trust2.png",
      figmaNodeUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=1559-78",
      memo: "2026 고객충성도 9년 연속 1위 안마의자 브랜드가 만든 붙이는 EMS 반전 · 1080×1440px"
    },
    {
      id: "thumb_trust1",
      selected: false,
      code: "신뢰 1 (후보)",
      title: "코코코~ 코지마~ 방금 노래로 읽으셨죠?",
      author: "김은혜",
      matchVariant: "b",
      matchLabel: "B안 (/b · 80년 신뢰)",
      utmContent: "thumb_trust1_song",
      img: "./th_trust1.png",
      figmaNodeUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=1616-73",
      memo: "익숙한 코지마 CM송 인지도 + 안마의자 부문 1위 메달 신뢰 강조 (노래 문구는 본사 확인 필요)"
    },
    {
      id: "thumb_str2",
      selected: false,
      code: "장점 2 (후보)",
      title: "달걀 한 알 무게가 근육을 움직입니다",
      author: "이정훈",
      matchVariant: "a",
      matchLabel: "A안 (/a · 제품 장점)",
      utmContent: "thumb_str2_egg70g",
      img: "./th_str2.png",
      figmaNodeUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=1559-84",
      memo: "70g을 왕란 한 알로 직관 비유 + ‘작은 놈이 힘이 장난 아니네요’ 실구매 강도 반전 후기"
    },
    {
      id: "thumb_str3",
      selected: false,
      code: "장점 3 (후보)",
      title: "마사지 받는 중인데 두 손이 놀아요",
      author: "1팀 후보",
      matchVariant: "a",
      matchLabel: "A안 (/a · 제품 장점)",
      utmContent: "thumb_str3_handsfree",
      img: "./th_str3.png",
      figmaNodeUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=1635-73",
      memo: "마사지건과 달리 붙이면 두 손이 완전히 자유로운 무선 편의성 · 공식 4K 모델컷 활용"
    },
    {
      id: "thumb_str4",
      selected: false,
      code: "장점 4 (후보)",
      title: "워치처럼 생겼는데, 마사지기라고?",
      author: "김은혜",
      matchVariant: "a",
      matchLabel: "A안 (/a · 제품 장점)",
      utmContent: "thumb_str4_watch",
      img: "./th_str4.png",
      figmaNodeUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=1559-97",
      memo: "워치형 터치 화면 차별점 + ‘1단계만 해도 쥐어짜는 느낌!!’ 네이버 ★4.78 실구매 후기 흰 카드"
    }
  ],
  abTests: [
    {
      round: "1차 (4주차 진행중)",
      variable: "[제품 장점 강조(70g·1단계 자극)] vs [브랜드 신뢰 강조(80년 코지마·안마의자)]",
      channel: "장점1 썸네일 → /a  |  신뢰2 썸네일 → /b",
      bounce10s: "목표 ≤55%",
      scroll40: "목표 ≥40%",
      ctaRate: "목표 ≥18%",
      memo: "12/30 배포 완료 · 승자 베이스를 5주차 메인 시안으로 채택"
    },
    {
      round: "2차 (5주차 초반)",
      variable: "초반 설득 순서: [한눈에 보기 요약 상단] vs [실제 느낌 움짤·원리 상단]",
      channel: "인스타 피드 · 오가닉 → 승자 베이스",
      bounce10s: "-",
      scroll40: "목표 ≥50%",
      ctaRate: "목표 ≥20%",
      memo: "섹션 도달률(s04~s07) 및 CTA 1·2 클릭 비중 비교"
    },
    {
      round: "3차 (5주차 후반)",
      variable: "타깃 유입 훅 비교: [직장인 스텔스/워치 반전] vs [러너·주부 두 손 자유]",
      channel: "1080×1440 썸네일 A/B → 중계페이지",
      bounce10s: "목표 ≤50%",
      scroll40: "목표 ≥50%",
      ctaRate: "목표 ≥20%",
      memo: "utm_content 별 유입 후 실제 구매 클릭 전환율 대조"
    },
    {
      round: "4차 (6주차)",
      variable: "소모품 저항 해소: [겔패드 1회 250원 비교표 + 함께 담기 CTA] 강화",
      channel: "중계페이지 A/B",
      bounce10s: "목표 ≤45%",
      scroll40: "목표 ≥70%",
      ctaRate: "목표 ≥25%",
      memo: "본품 CTA + 리필 겔패드(refill_gelpad) 동시 클릭률 측정"
    },
    {
      round: "5차 (7주차)",
      variable: "최종 마스터 상세페이지 vs 기존 스토어 상세페이지 실전환 검증",
      channel: "네이버 브랜드스토어 / 자사몰",
      bounce10s: "목표 ≤40%",
      scroll40: "목표 ≥80%",
      ctaRate: "목표 ≥27%",
      memo: "최종 구매 전환율 1.3배(0.05% → 0.065%+) 실측 마감"
    }
  ],
  assets20: [
    { no: 1, cat: "상세 신규섹션", title: "최상단 도착보장 · 오늘출고 신뢰 배너 (s01)", owner: "김소영·공동V3", targetIssue: "배송·혜택 체감 부족 해소", done: true },
    { no: 2, cat: "상세 신규섹션", title: "A안 첫 화면 히어로 — ‘70g 안에 담은 확실한 시원함’ + 3대 신뢰바 (s02)", owner: "1팀 공동", targetIssue: "제품 정체성 및 강도 선입견 즉시 돌파", done: true },
    { no: 3, cat: "상세 신규섹션", title: "B안 첫 화면 히어로 — ‘80년 안마기 명가 코지마가 만든 EMS’ 안마의자 연출 (s02)", owner: "이정훈·공동V3", targetIssue: "10만 원대 가격 정당화 및 브랜드 신뢰 전진 배치", done: true },
    { no: 4, cat: "상세 신규섹션", title: "★ 4.78 실구매 베스트 리뷰 3열 카드 + 리뷰 직후 중간 CTA 1 (s03)", owner: "김은혜·신정민", targetIssue: "리뷰 61.4% 강도 극찬으로 초반 의심 해소", done: true },
    { no: 5, cat: "상세 신규섹션", title: "‘이 3가지만 기억하세요’ 코지비트 한눈에 보기 6대 스펙 요약 (s04)", owner: "김소영", targetIssue: "긴 상세페이지 이탈 전 핵심 강점 요약", done: true },
    { no: 6, cat: "상세 신규섹션", title: "EMS 원리 직관 도해 — 마사지건·손마사지·테이핑 vs 저주파 비교 (s06)", owner: "신정민·이정훈", targetIssue: "어려운 EMS 원리와 마사지건 대비 차별점 시각화", done: true },
    { no: 7, cat: "상세 신규섹션", title: "‘실제로 이런 느낌이에요’ 두드림·쥐어짜는 체감 움짤 + VOC 매칭 (s07)", owner: "1팀 공동", targetIssue: "온라인에서 전기 자극 체감이 안 되는 병목 해결", done: true },
    { no: 8, cat: "상세 신규섹션", title: "러너·사무직·주부 ‘코지비트와 함께한 하루 15분’ 일상 루틴 (s08)", owner: "김은혜·김소영", targetIssue: "러너 편중 탈피 및 사무직·육아 일상 타깃 확장", done: true },
    { no: 9, cat: "상세 신규섹션", title: "‘이런 분들께 추천합니다’ 가로 스와이프 카드 + 중간 CTA 2 (s09)", owner: "1팀 공동", targetIssue: "모바일 세로 피로도 감소 및 부모님 선물 수요 포착", done: true },
    { no: 10, cat: "상세 신규섹션", title: "누구나 1분 퀵 사용가이드 3단계 + 공식 유튜브 영상 임베드 (s10)", owner: "김은혜·이정훈", targetIssue: "초기 사용법 미숙 및 작동 불량 오인 방지", done: true },
    { no: 11, cat: "상세 신규섹션", title: "1~10단계 강도 체감 가이드 & 스마트워치형 조작부 4화면(일시정지·X알림·기록) (s12)", owner: "신정민·김은혜", targetIssue: "워치형 터치 UI 강점 부각 및 미밀착 X표시 불량 오해 해소", done: true },
    { no: 12, cat: "상세 신규섹션", title: "6개 부위별 부착 방향(가로/세로) 사진 가이드 & 가족 함께 붙이기 제안 (s13)", owner: "이정훈·김은혜", targetIssue: "불만 1위(등·허리 혼자 부착 어려움) 솔직 안내 및 해결", done: true },
    { no: 13, cat: "상세 신규섹션", title: "겔패드 1회 250원대 비용 비교표(vs 마사지숍·테이핑) + KTR 비자극 시험 + 리필 CTA (s14~16)", owner: "김은혜·김소영", targetIssue: "소모품 유지비 저항 해소 및 리필 교차구매 유도", done: true },
    { no: 14, cat: "상세 신규섹션", title: "스펙 오류 9곳 교정 ‘기본형 vs 미니’ 비교표 + 실물 구성품 8종 + 마그네틱 충전/대화형 Q&A (s17~24)", owner: "이정훈·신정민", targetIssue: "모델 혼동·구성품 누락 오해·반품(불량 오인 53.5%) 감소", done: true },
    { no: 15, cat: "광고 썸네일 (3:4)", title: "[선정 · 장점 1] 부장님은 모릅니다, 저 지금 마사지 받는 중 (1080×1440)", owner: "1팀 선정", targetIssue: "사무직 스텔스 착용 + 센 자극 호기심 클릭 유도", done: true },
    { no: 16, cat: "광고 썸네일 (3:4)", title: "[선정 · 신뢰 2] 안마의자의 코지마, 이번엔 붙입니다 (1080×1440)", owner: "이정훈·1팀 선정", targetIssue: "안마의자 1위 브랜드 신뢰 기반 B안 유입", done: true },
    { no: 17, cat: "광고 썸네일 (3:4)", title: "[후보 · 신뢰 1] 코코코~ 코지마~ 방금 노래로 읽으셨죠? (1080×1440)", owner: "김은혜", targetIssue: "CM송 인지도 활용 스크롤 정지 후킹", done: true },
    { no: 18, cat: "광고 썸네일 (3:4)", title: "[후보 · 장점 2] 달걀 한 알 무게가 근육을 움직입니다 (1080×1440)", owner: "이정훈", targetIssue: "70g 초경량 직관 비유 + 실구매 강도 후기 결합", done: true },
    { no: 19, cat: "광고 썸네일 (3:4)", title: "[후보 · 장점 3] 마사지 받는 중인데 두 손이 놀아요 (1080×1440)", owner: "1팀 공동", targetIssue: "두 손 자유 무선 편의성 직관 전달", done: true },
    { no: 20, cat: "광고 썸네일 (3:4)", title: "[후보 · 장점 4] 워치처럼 생겼는데, 마사지기라고? + ★4.78 후기 카드 (1080×1440)", owner: "김은혜", targetIssue: "워치 오해 반전 + 네이버 실구매 평점 신뢰 결합", done: true }
  ],
  diagnoses: [
    { id: "d01", cat: "정체성·첫화면", issue: "첫 화면만 보고 마사지기인지 알 수 없음 (지인 7명 중 0명 인지)", action: "첫 히어로에 실제 착용/켜진 워치 화면 + ‘무선 EMS 저주파기’ 명시", owner: "1팀 전체", status: "반영완료" },
    { id: "d02", cat: "신뢰·강도 의심", issue: "70g 작은 크기 때문에 ‘약할 것 같다’는 선입견으로 초반 이탈", action: "리뷰 61.4%(강도 호평) 기반 ★4.78 리얼 후기 3열 + 즉시 CTA 상단 배치", owner: "김은혜·신정민", status: "반영완료" },
    { id: "d03", cat: "타깃 편중", issue: "마라톤·러너에만 치중되어 사무직·주부·선물 수요를 놓침", action: "러너·사무직·주부 하루 15분 루틴 및 스와이프 추천 카드로 확장", owner: "1팀 전체", status: "반영완료" },
    { id: "d04", cat: "반품·불량 오인", issue: "반품 중 불량 53.5%이나 자석 충전 방향·미밀착(X 표시) 오인이 다수", action: "1분 퀵 가이드 영상 + X 표시·충전 방향 안내 + 대화형 Q&A 배치", owner: "이정훈·신정민", status: "반영완료" },
    { id: "d05", cat: "소모품 비용 저항", issue: "겔패드 유지비가 비쌀 것 같아 구매 망설임 (아쉬움 19.6%)", action: "1회 약 250~300원(마사지숍·테이핑 대비) 비교표 및 리필 함께 담기 연결", owner: "김은혜·김소영", status: "반영완료" },
    { id: "d06", cat: "모델 선택 혼란", issue: "기본형 vs 미니 차이 혼동 및 기존 비교표 스펙 오류 9곳 존재", action: "스펙 9곳 전수 교정 비교표 및 실물 구성품 8종 사진으로 교체", owner: "이정훈", status: "반영완료" }
  ],
  complianceRules: [
    { pattern: "치료|완치|치유|의료기기", level: "danger", reason: "공산품 EMS를 의료기기로 오인하게 하는 절대 금지 표현", replace: "마사지 · 근육 컨디셔닝 · 리프레시 · 일상 케어" },
    { pattern: "통증\\s*완화|통증\\s*해소|통증\\s*제거|통증이\\s*사라|진통", level: "danger", reason: "‘통증 완화/치료’는 의료기기 효능 표방으로 사용 금지", replace: "뭉치고 뻐근한 부위를 시원하게 · 묵직한 피로감 케어" },
    { pattern: "물리치료|한의원\\s*침|도수치료|재활치료", level: "danger", reason: "의료 행위 직접 비유 금지", replace: "전문 마사지를 받는 듯한 리듬감 있는 저주파 자극" },
    { pattern: "염증|부종|붓기\\s*제거|붓기\\s*완화|혈액순환\\s*개선|세포\\s*재생", level: "danger", reason: "의학적 효능·질병 개선 오인 표현 금지", replace: "무거운 다리를 가볍고 개운하게 · 근육 수축·이완 보조" },
    { pattern: "산후|출산\\s*직후\\s*추천|임산부\\s*추천", level: "danger", reason: "임신 초기·출산 직후는 사용 금지 대상임", replace: "집안일·육아로 쉴 틈 없이 몸을 쓰는 분" },
    { pattern: "무소음", level: "warn", reason: "리뷰 #174 전원·버튼 조작 시 ‘삐’ 알림음이 나므로 ‘무소음’ 단정 주의", replace: "모터 진동음 없이 조용하게 · 사무실에서도 티 안 나게" },
    { pattern: "애플워치|갤럭시워치|Apple\\s*Watch", level: "warn", reason: "타사 상표명 직접 표기 주의 (리뷰는 ○○워치 마스킹)", replace: "스마트워치처럼 익숙한 터치 화면 · ○○워치" },
    { pattern: "70년|70주년", level: "warn", reason: "복정제형 창립 80년(80주년) 기준으로 통일 완료", replace: "80년 역사의 안마기 명가 · 80년 안마의자 전문 코지마" },
    { pattern: "1년\\s*무상|12개월\\s*무상", level: "warn", reason: "네이버(6개월) vs 쿠팡(1년) 표기 차이 PD님 확인 중 (미니는 A/S 없음)", replace: "본사 공식 확인 기준(현재 시안 6개월 무상 A/S)으로 통일" }
  ]
};
