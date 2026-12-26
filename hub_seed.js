window.HUB_SEED = {
  teamPin: "0129",
  members: [
    { id: "김은혜", role: "리마인더 · 리뷰 300건 · 중계/GA4", color: "#E5675C" },
    { id: "신정민", role: "팀장 · 카피/시안 총괄 · 소통 창구", color: "#2563EB" },
    { id: "김소영", role: "총무 · 시안 v4 · 예산/결과서", color: "#059669" },
    { id: "이정훈", role: "서기 · 부족점 진단 30건 · 시안/비교표", color: "#7C3AED" }
  ],
  quickLinks: [
    { title: "1팀 노션 대시보드", desc: "일정 · 할 일(`꾸잉` 연동) · 신문 스크랩", url: "https://www.notion.so/434df026f1f981f38c8cd54b589144ed", badge: "Notion" },
    { title: "1팀 피그마 메인 보드", desc: "개인 시안 4종 · 공동 시안 V1~V3 · 경쟁사 비교", url: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho", badge: "Figma" },
    { title: "본사 공식 에셋 드라이브 (441컷)", desc: "12/24 PD님 공유 · 4K 연출컷 · 누끼 원본", url: "https://drive.google.com/drive/folders/1Wqu6eFjZWd4bxNnlrCSlyi7loIL5G0CA?usp=sharing", badge: "Drive" },
    { title: "12/31 중간발표 PD 가이드", desc: "코지비트 1팀 전용 발표 흐름 · 3줄 멘트", url: "https://filmep5-hub.vercel.app/midterm/cozybeat-1", badge: "Guide" },
    { title: "12/26 통합 미팅 클로바노트", desc: "1~6팀 + 본사 PM 전체 미팅 47분 녹취록", url: "https://clovanote.naver.com/s/iti7S4qQwseZ2iK2TzKMjZS", badge: "Meeting" },
    { title: "1팀 회의록 모음집 (시트)", desc: "주차별 회의록 · 오프라인 미팅 정리", url: "https://docs.google.com/spreadsheets/d/1eAfmTbtT04PVYe1woIGLQpbh_zI0-i1qagErUODNsVs/edit?usp=sharing", badge: "Sheet" },
    { title: "중간발표 PPT 제출 가이드", desc: "12/28(월) 12:00 마감 · 5~7장 PDF + 부록", url: "https://docs.google.com/presentation/d/1KapxVB6-inwD1CjpgVqA6AyallDNVam5vgGUZ-0fKzE/edit", badge: "Slides" },
    { title: "코지마 스마트스토어 (본품)", desc: "실제 판매 페이지 · 가격/평점 대조 기준", url: "https://brand.naver.com/cozyma/products/13446975574", badge: "Store" }
  ],
  kpis: [
    { id: "kpi_cvr", type: "기본", name: "구매 전환율 (최종)", current: 0.05, target: 0.065, unit: "% (1.3배)", progress: 35, owner: "1팀 전체", weekGoal: "4주: 일부 공개 결제 연결 · 실매출 퍼널 가동", evidence: "", note: "기준값 8~11월 평균 0.05% (월 유입 107,506명)" },
    { id: "kpi_diag", type: "기본", name: "상세페이지 부족점 진단", current: 30, target: 30, unit: "건", progress: 100, owner: "이정훈 · 1팀", weekGoal: "2주차 30건 달성 완료", evidence: "https://cozybeat-1team.vercel.app/#sianlog", note: "이탈 병목 · 심의 · 스펙 불일치 30건 도출 완료" },
    { id: "kpi_rev", type: "기본", name: "리뷰 · 문의 VOC 분석", current: 300, target: 300, unit: "건", progress: 100, owner: "김은혜 · 1팀", weekGoal: "본품 261건 + 미니/겔패드 합산 300건+ 완료", evidence: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=324-2", note: "강도·시원함 호평 61.4% / 혼자 조작 아쉬움 29.4%" },
    { id: "kpi_asset", type: "기본", name: "개선 소재 제작", current: 14, target: 20, unit: "건", progress: 70, owner: "1팀 전체", weekGoal: "4주(12/28): 20건 채워 적용안 확정", evidence: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=571-2", note: "v1(5건) → v2/v3(14건) → 4주차 20건 목표" },
    { id: "kpi_ab", type: "기본", name: "A/B 테스트 실행", current: 0, target: 5, unit: "회", progress: 15, owner: "1팀 전체", weekGoal: "4주 1차(이월분) → 5주 2·3차 → 6주 4차 → 7주 5차", evidence: "", note: "사측 일정으로 3주차 측정 이월 (총 5회 유지)" },
    { id: "kpi_survey", type: "1팀 확장", name: "고객 설문 검증", current: 25, target: 100, unit: "건", progress: 25, owner: "1팀 전체", weekGoal: "4주 누적 50건 · 6주 100건", evidence: "", note: "첫인상 정체성 오인(워치 vs 마사지기) 설문 보완" },
    { id: "kpi_comp", type: "1팀 확장", name: "경쟁사 상세 비교", current: 6, target: 10, unit: "곳", progress: 60, owner: "1팀 전체", weekGoal: "클럭·닥터웰·머슬아머·휴비딕·힐링팩토리 등 10곳", evidence: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=0-1", note: "피그마 1페이지에 경쟁 5종+자사 3종 수집됨" },
    { id: "kpi_bounce", type: "1팀 확장", name: "접속 후 10초 이탈률", current: 65, target: 35, unit: "% 이하", progress: 40, owner: "김은혜 · 1팀", weekGoal: "4주 55% → 최종 35% 목표", evidence: "", note: "GA4 engaged_10s 이벤트 기준" },
    { id: "kpi_scroll", type: "1팀 확장", name: "핵심 구간 스크롤 도달률", current: 30, target: 80, unit: "%", progress: 38, owner: "김은혜 · 1팀", weekGoal: "4주 40% → 6주 70% → 최종 80%+", evidence: "", note: "GA4 section_view 기준" },
    { id: "kpi_cta", type: "1팀 확장", name: "구매 CTA 클릭률", current: 9, target: 30, unit: "%", progress: 30, owner: "1팀 전체", weekGoal: "4주 18% → 최종 30% 목표", evidence: "", note: "중간 CTA 2·3·4번 + 하단 고정바 합산" }
  ],
  designs: [
    {
      id: "v3_joint",
      title: "공동 시안 V3 (플로우 재구성)",
      author: "1팀 공동 (정민·은혜·소영·정훈)",
      updated: "12/26 최신",
      badge: "12/28 제출 메인",
      figmaUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=1160-113",
      summary: "팀원 4명의 강점 섹션을 통합 재구성한 공동 V3. 소영님 상단 배송배너·한눈에 보기 + 신뢰 첫화면(별 3개 통일) + 레퍼런스 리뷰 + 마사지건 비교 + 1분 퀵 가이드 영상 자리 반영.",
      images: [
        { label: "[2] 첫 화면 (신뢰 · 별 3개 통일)", src: "./v3_02_hero.png" },
        { label: "[3] 리얼 리뷰 (레퍼런스 적용)", src: "./v3_03_reviews.png" },
        { label: "[5] 한눈에 보기 (소영님 시안 결합)", src: "./v3_05_overview.png" },
        { label: "[7] 마사지건 비교 (멜리언스 레퍼런스)", src: "./v3_07_gun_compare.png" }
      ],
      comments: [
        { author: "이정훈", date: "12/26", text: "첫 화면 별 3개 통일 완료했고, 1분 퀵 사용가이드에 코지마 공식 유튜브 영상 자리 추가해 두었습니다." }
      ]
    },
    {
      id: "eunhye_a04",
      title: "김은혜 시안 · A안 v0.4 (하루를 함께하는)",
      author: "김은혜",
      updated: "12/23 업데이트",
      badge: "개인 시안 1",
      figmaUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=315-2",
      summary: "1순위(러닝하는 3040 직장인 여성) & 2순위(부모님 선물) 타깃 설계. ‘작지만 강하다!’ 7개 가로 말풍선 후기 + 2×2 다크 페인포인트 + 워치형 4분할 직관 조작 UI가 강점.",
      images: [
        { label: "00 첫 화면 (히어로 · 메달 · 신뢰 숫자)", src: "./eunhye_00_hero.png" },
        { label: "00-1 ‘작지만 강하다!’ 100% 리얼 후기 7선", src: "./eunhye_01_reviews.png" },
        { label: "00-1.5 고객 페인포인트 (2×2 다크 그리드)", src: "./eunhye_02_painpoints.png" },
        { label: "04 POINT 3 스마트워치형 직관 터치 조작", src: "./eunhye_04_ui.png" }
      ],
      comments: [
        { author: "신정민", date: "12/24", text: "후기는 세로 나열보다 은혜님 시안처럼 지그재그 가로 말풍선이 훨씬 가독성이 좋고, 터치 인터페이스 섹션도 깔끔해요!" }
      ]
    },
    {
      id: "jungmin_s01",
      title: "신정민 시안 · S00 썸네일 4종 + S01~S10",
      author: "신정민",
      updated: "12/25 업데이트",
      badge: "개인 시안 2",
      figmaUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=416-2",
      summary: "A/B 테스트용 대표 썸네일 4종과 ‘스텔스 하루(10% 독창 포인트)’, 한눈에 이해되는 EMS 원리·10단계 자극 차이 그래프, 대화형 Q&A 구성이 강점.",
      images: [
        { label: "S00 A/B 테스트 대표 썸네일 4종", src: "./jungmin_thumbs_4.png" },
        { label: "S01 히어로 · 제품 디자인 정면 승부", src: "./jungmin_s01_hero.png" },
        { label: "S05 EMS 원리 · 3모드 · 10단계 핵심 정보", src: "./jungmin_s05_ems.png" }
      ],
      comments: [
        { author: "김소영", date: "12/24", text: "EMS 원리랑 단계별 10단계 자극 차이, 그리고 하단 대화형 QnA 정리가 보기 쉽고 가독성이 제일 좋았어요." }
      ]
    },
    {
      id: "soyoung_v4",
      title: "김소영 시안 · v4 타임라인 & 상단 배너",
      author: "김소영",
      updated: "12/23 v4",
      badge: "개인 시안 3",
      figmaUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=884-2",
      summary: "최상단 무료배송·오늘출고 신뢰 배너, 질문형 인트로, 한눈에 보기 요약 카드, 07:00~23:00 시간대별 몰입 타임라인과 구성품 디자인이 강점.",
      images: [
        { label: "김소영 시안 v4 상단 배너 & 히어로 구간", src: "./soyoung_v4_hero.png" },
        { label: "한눈에 보기 요약 (공동 V3 채택본)", src: "./v3_05_overview.png" }
      ],
      comments: [
        { author: "이정훈", date: "12/24", text: "무료배송·오늘 출고를 소영님 시안처럼 맨 위 배너로 올리고 후기 밑에 ‘한눈에 보기’를 넣으니 흐름이 탄탄해졌어요." }
      ]
    },
    {
      id: "junghoon_wf",
      title: "이정훈 시안 · 브랜드 신뢰 히어로 & 새 비교표",
      author: "이정훈",
      updated: "12/26 보완",
      badge: "개인 시안 4",
      figmaUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=368-2",
      summary: "‘안마의자 전문 코지마가 만든 저주파기’ 가격 타당성 설득 히어로 A/B안, 9곳 스펙 오류를 바로잡은 기본형·미니 새 비교 디자인, 실물 8종 구성품 섹션.",
      images: [
        { label: "01 첫 화면 A안 (코지마 브랜드 신뢰 강조)", src: "./junghoon_hero_a.png" },
        { label: "01 첫 화면 B안 (수상 메달 + 코지비트)", src: "./junghoon_hero_b.png" },
        { label: "나에게 맞는 코지비트 · 새 비교표 디자인", src: "./junghoon_compare_new.png" },
        { label: "구성품 명확화 · 실물 사진 8종 버전", src: "./junghoon_items_new.png" }
      ],
      comments: [
        { author: "김은혜", date: "12/25", text: "기본형 vs 미니 비교표에서 기존 상세페이지랑 달랐던 정보 9곳 잡아주신 거랑 실물 구성품 사진 교체가 반품 방지에 딱이에요!" }
      ]
    }
  ],
  masterSlots: [
    {
      slotId: "s00",
      slotTitle: "00 · 최상단 배너 & 첫 화면 (Hero)",
      teamNote: "피그마 합의: 상단 무료배송·오늘출고 배너(소영안) + 몸에 붙인 직관 컷 & 별 3개 통일 신뢰바(V3/은혜/정훈안)",
      selected: "v3_hero",
      options: [
        { id: "v3_hero", label: "공동 V3 (배송배너 + 신뢰 히어로)", author: "공동 V3", img: "./v3_02_hero.png", nodeUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=1160-781" },
        { id: "eh_hero", label: "은혜안 (하루를 함께하는 + 메달)", author: "김은혜", img: "./eunhye_00_hero.png", nodeUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=315-8" },
        { id: "jh_hero_a", label: "정훈 A안 (코지마가 만든 저주파기)", author: "이정훈", img: "./junghoon_hero_a.png", nodeUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=1001-44" },
        { id: "jm_hero", label: "정민 S01 (제품 디자인 정면 승부)", author: "신정민", img: "./jungmin_s01_hero.png", nodeUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=416-6" }
      ]
    },
    {
      slotId: "s01",
      slotTitle: "01 · 초반 신뢰 쐐기 (100% 리얼 후기)",
      teamNote: "피그마 합의: ‘세로 나열보다 은혜님 시안처럼 가로 말풍선이 가독성 좋음’ + 워치 언급 후기 상단 배치로 정체성 오해 즉시 해소",
      selected: "eh_rev",
      options: [
        { id: "eh_rev", label: "은혜안 (‘작지만 강하다!’ 7개 말풍선)", author: "김은혜", img: "./eunhye_01_reviews.png", nodeUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=315-585" },
        { id: "v3_rev", label: "공동 V3 (레퍼런스 리뷰 카드형)", author: "공동 V3", img: "./v3_03_reviews.png", nodeUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=1162-113" }
      ]
    },
    {
      slotId: "s02",
      slotTitle: "02 · 고객 페인포인트 & 무소음 반전 환기",
      teamNote: "피그마 합의: 붙이는 법이 바로 나오기보다 고객 페인포인트(러너·직장인·주부·부모님)와 ‘시계? 아뇨 마사지기입니다’ 환기 배치",
      selected: "eh_pain",
      options: [
        { id: "eh_pain", label: "은혜안 (2×2 타깃별 다크 페인포인트)", author: "김은혜", img: "./eunhye_02_painpoints.png", nodeUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=813-18" },
        { id: "stealth_unfair", label: "초안 (‘저희도 억울합니다’ 무소음·시계 반전)", author: "1팀 신규소재", img: "./section_stealth_unfair.png", nodeUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=1128-33" }
      ]
    },
    {
      slotId: "s03",
      slotTitle: "03 · 핵심 강점 한눈에 보기",
      teamNote: "피그마 합의: ‘후기/환기 밑에 소영님 시안의 한눈에 보기 배치’",
      selected: "sy_overview",
      options: [
        { id: "sy_overview", label: "소영안 · V3 채택 (한눈에 보기 요약)", author: "김소영 · V3", img: "./v3_05_overview.png", nodeUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=1165-116" },
        { id: "sy_v4_top", label: "소영 v4 (질문 인트로 + 한눈에 보기)", author: "김소영", img: "./soyoung_v4_hero.png", nodeUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=884-3" }
      ]
    },
    {
      slotId: "s04",
      slotTitle: "04 · EMS 원리 · 10단계 강도 · 마사지건 비교",
      teamNote: "피그마 합의: ‘EMS 원리와 10단계 자극 차이는 정민님 시안이 가장 이해하기 쉬움’ + ‘마사지건 두 손 자유 비교’",
      selected: "v3_gun",
      options: [
        { id: "v3_gun", label: "공동 V3 (멜리언스 레퍼런스 마사지건 비교)", author: "공동 V3", img: "./v3_07_gun_compare.png", nodeUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=1169-113" },
        { id: "jm_ems", label: "정민 S05 (EMS 원리 · 3모드 · 10단계)", author: "신정민", img: "./jungmin_s05_ems.png", nodeUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=416-152" }
      ]
    },
    {
      slotId: "s05",
      slotTitle: "05 · 스마트워치형 터치 조작 인터페이스",
      teamNote: "피그마 합의: ‘은혜님 인터페이스 시안 채택 — 일시정지 · X 부착감지 · 초단위 타이머 · 사용기록 4분할’",
      selected: "eh_ui",
      options: [
        { id: "eh_ui", label: "은혜안 (스마트워치처럼 톡, 4화면 직관 가이드)", author: "김은혜", img: "./eunhye_04_ui.png", nodeUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=497-133" }
      ]
    },
    {
      slotId: "s06",
      slotTitle: "06 · 기본형 vs 미니 모델 비교 & 실물 구성품",
      teamNote: "피그마 합의: ‘정훈님이 스펙 9곳 교정하고 실사 착용컷·실물 구성품 8종으로 새로 만든 버전 채택’",
      selected: "jh_comp",
      options: [
        { id: "jh_comp", label: "정훈 새 디자인 (기본형 vs 미니 실사 비교표)", author: "이정훈", img: "./junghoon_compare_new.png", nodeUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=1138-265" },
        { id: "jh_items", label: "정훈 새 사진 버전 (실물 구성품 8종 명확화)", author: "이정훈", img: "./junghoon_items_new.png", nodeUrl: "https://www.figma.com/design/rfc5IpzmbVvMcNNobUh7Ho?node-id=1148-96" }
      ]
    }
  ],
  thumbnails: [
    {
      id: "th_watch_reverse",
      name: "① [정체성 반전형] 시계? 아뇨, 붙이는 마사지기!",
      target: "3040 사무직 직장인 · 전체",
      hookType: "정체성 직관 전달 (병목 1위 돌파)",
      badgeText: "70년 코지마 EMS",
      headline: "시계? 아뇨, 마사지기입니다",
      subcopy: "선 없이 착! 회의실에서도 티 안 나는 15분",
      bgImg: "./attach_arm.jpg",
      isCustomCard: true
    },
    {
      id: "th_power_review",
      name: "② [반전 강도·후기형] 70g인데 1단계부터 묵직!",
      target: "마사지 강도 의심 고객 · 운동족",
      hookType: "반전 파워 · 평점 4.78 리얼후기",
      badgeText: "★ 4.78 실구매 극찬",
      headline: "작다고 얕봤다가 1단계에 깜짝",
      subcopy: "“70g인데 물리실 안 부러워요” 무선 저주파",
      bgImg: "./attach_shoulder.jpg",
      isCustomCard: true
    },
    {
      id: "th_runner_figma",
      name: "③ [피그마 초안] 과감한 러너 리커버리편",
      target: "1순위: 오전 러닝 취미 3040 직장인",
      hookType: "피그마 1130:89 실제 시안",
      badgeText: "러닝 후 15분",
      headline: "뛰고 난 종아리, 붙이고 15분 끝",
      subcopy: "두 손 자유로운 무선 EMS 리커버리",
      bgImg: "./thumb_runner_draft.png",
      isCustomCard: false
    },
    {
      id: "th_jungmin_4",
      name: "④ [피그마 S00] 신정민 A/B 썸네일 4종 시트",
      target: "A/B 다안 비교용",
      hookType: "피그마 888:2 4종 세트",
      badgeText: "A/B 4종",
      headline: "코지비트 대표 썸네일 4종 세트",
      subcopy: "클릭 시 원본 확대 가능",
      bgImg: "./jungmin_thumbs_4.png",
      isCustomCard: false
    },
    {
      id: "th_parent_gift",
      name: "⑤ [2순위 선물·신뢰형] 부모님도 톡 누르면 끝",
      target: "2순위: 부모님 선물 찾는 3050 자녀",
      hookType: "브랜드 신뢰 + 워치형 큰 화면",
      badgeText: "고객충성도 1위 코지마",
      headline: "부모님 어깨·다리, 톡 누르면 끝",
      subcopy: "70g 초경량 · 큰 화면 무선 저주파 마사지기",
      bgImg: "./buy_colors.jpg",
      isCustomCard: true
    }
  ],
  abTests: [
    { round: "1차 (4주차 · 이월분)", variable: "첫 화면/유입 훅: [시계 반전형] vs [러너·직장인 일상형]", channel: "인스타 피드 → 중계페이지", status: "준비중", stay10s: "-", scrollDepth: "-", ctaRate: "-", memo: "본사 일부 공개 결제 페이지 연결 병행 검토" },
    { round: "2차 (5주차 초반)", variable: "강도 의심 해소: [★4.78 리뷰 상단] vs [10단계 파형/영상 상단]", channel: "인스타 · 메타 A/B", status: "예정", stay10s: "-", scrollDepth: "-", ctaRate: "-", memo: "스크롤 50% 도달률 및 CTA 1·2 클릭 비교" },
    { round: "3차 (5주차 후반)", variable: "마사지건 대비 소구: [두 손 자유 비교표] 유무", channel: "중계페이지 B안", status: "예정", stay10s: "-", scrollDepth: "-", ctaRate: "-", memo: "중간 CTA 3 클릭률 비교" },
    { round: "4차 (6주차)", variable: "소모품 불안 해소: [겔패드 1회 250원대 가성비 안내] 배치", channel: "중계페이지 + 묶음 CTA", status: "예정", stay10s: "-", scrollDepth: "-", ctaRate: "-", memo: "본품+겔패드 함께 담기 클릭 비중 확인" },
    { round: "5차 (7주차)", variable: "최종 마스터 페이지 vs 기존 스토어 상세페이지", channel: "스마트스토어 / 자사몰 실측", status: "예정", stay10s: "-", scrollDepth: "-", ctaRate: "-", memo: "최종 구매 전환율 1.3배(0.05%→0.065%+) 검증" }
  ],
  diagnoses: [
    { id: "d01", cat: "정체성·첫화면", issue: "첫 화면만 보고 마사지기인지 알 수 없음 (지인 7명 중 0명 인지, 스마트워치로 오인)", action: "첫 히어로에 실제 신체(어깨·종아리) 부착 컷 + ‘붙이는 무선 EMS 저주파 마사지기’ 명시", owner: "김은혜·신정민", status: "반영완료" },
    { id: "d02", cat: "신뢰·강도 의심", issue: "70g 작은 크기 때문에 ‘약할 것 같다’는 선입견으로 초반 이탈 발생", action: "리뷰 61.4%(강도·시원함 호평) 기반 ‘작지만 강하다! 1단계부터 충분’ 리얼 후기 최상단 전진 배치", owner: "김은혜", status: "반영완료" },
    { id: "d03", cat: "타깃 편중", issue: "기존 페이지가 마라톤·러너에만 치중되어 4050 여성·사무직·주부·선물 수요를 놓침", action: "러너·직장인·주부·부모님 2×2 페인포인트 및 아침~밤 하루 15분 루틴으로 타깃 확장", owner: "1팀 전체", status: "반영완료" },
    { id: "d04", cat: "반품·불량 오인", issue: "반품 중 불량 사유가 53.5%이나 실제로는 자석 충전 방향 미숙·전압 숫자 변동·미밀착(X 표시) 오인이 다수", action: "1분 퀵 가이드 + ‘이럴 땐 불량이 아니에요(X 표시·전압 표시·DC 5V/1A 충전)’ 사전 안내 강화", owner: "이정훈·김은혜", status: "반영완료" },
    { id: "d05", cat: "구성품·반품 규정", issue: "어댑터 미포함 오해 및 겔패드 부착 후 단순변심 반품 불가 규정을 못 보고 개봉해 CS 발생", action: "실물 사진 8종 구성품 명확화(어댑터 미포함 고지) + 구매 전 확인 접이식 안내 배치", owner: "이정훈·김소영", status: "반영완료" },
    { id: "d06", cat: "소모품 비용 저항", issue: "겔패드가 소모품이라는 점만 보고 유지비가 비쌀 것 같아 구매 망설임 (리뷰 아쉬움 19.6%)", action: "25~30회(약 한 달) 사용 · 1회 약 250~300원 계산 근거를 투명하게 공개하고 리필 함께 담기 유도", owner: "김은혜·김소영", status: "반영완료" },
    { id: "d07", cat: "혼자 부착 한계", issue: "등·허리 뒤쪽은 혼자 붙이고 조작하기 불편하다는 리뷰 불만 (아쉬움 1위 29.4%)", action: "혼자 붙이기 쉬운 부위(어깨 앞·팔·종아리)와 가족이 붙여주면 좋은 부위(등·허리)를 솔직하게 구분 안내", owner: "김은혜·이정훈", status: "반영완료" },
    { id: "d08", cat: "모델 선택 혼란", issue: "코지비트 기본형과 미니의 차이(충전식 vs 배터리 일체형 60회, A/S 유무)가 헷갈리고 기존 표 스펙 오류 9곳 존재", action: "스펙 9곳 전수 교정 및 ‘매일 쓸 거면 기본형 vs 입문 체험은 미니’ 비교표 신설", owner: "이정훈", status: "반영완료" },
    { id: "d09", cat: "가독성·모바일", issue: "모바일 쇼핑 비중이 84~88%인데 기존 상세페이지는 글씨가 작고 한 화면에 5줄 이상 빽빽함", action: "모바일 기준 큰 타이포그래피, 한 블록 3~4줄 이내 압축, 하단 고정 구매바 적용", owner: "1팀 전체", status: "반영완료" },
    { id: "d10", cat: "본사 에셋 혼동", issue: "공식 에셋 중 ‘코지비트 모델컷_7.jpg’는 파일명은 본품이나 실제 종아리 착용 제품은 미니임", action: "본품 상세페이지에서 해당 컷 제외 및 스태프 손끝 노출 B컷 필터링", owner: "1팀 전체", status: "검수기준 등록" }
  ],
  complianceRules: [
    { pattern: "치료|완치|치유|의료기기", level: "danger", reason: "공산품 EMS를 의료기기로 오인하게 하는 절대 금지 표현 (심의 반려 1순위)", replace: "마사지 · 근육 컨디셔닝 · 리프레시 · 일상 케어" },
    { pattern: "통증\\s*완화|통증\\s*해소|통증\\s*제거|통증이\\s*사라|진통", level: "danger", reason: "‘통증 완화/치료’는 의료기기 효능 표방으로 사용 금지", replace: "뭉치고 뻐근한 부위를 시원하게 · 묵직한 피로감 케어" },
    { pattern: "물리치료|한의원\\s*침|도수치료|재활치료", level: "danger", reason: "의료 행위(물리치료 등) 직접 비유 금지 (리뷰 인용 시에도 해당 단어 제외 권장)", replace: "전문 마사지를 받는 듯한 리듬감 있는 저주파 자극" },
    { pattern: "염증|부종|붓기\\s*제거|붓기\\s*완화|혈액순환\\s*개선|세포\\s*재생", level: "danger", reason: "의학적 효능·질병 예방/개선 오인 표현 금지", replace: "무거운 다리를 가볍고 개운하게 · 근육 수축·이완 보조" },
    { pattern: "산후|출산\\s*직후\\s*추천|임산부\\s*추천", level: "danger", reason: "임신 초기·출산 직후는 ‘사용 금지 대상’이며 임산부는 의사 상담 대상임", replace: "집안일·육아로 쉴 틈 없이 몸을 쓰는 분 (산후 표현 제외)" },
    { pattern: "애플워치|갤럭시워치|Apple\\s*Watch", level: "warn", reason: "타사 등록 상표명 직접 표기 주의 (리뷰 원문은 ○○워치 마스킹 필수)", replace: "스마트워치처럼 익숙한 터치 화면 · ○○워치" },
    { pattern: "96,000원|9만\\s*6천", level: "warn", reason: "96,000원은 기간 한정 쿠폰가이므로 상시 상세페이지 고정 표기 주의", replace: "정가 198,000원 → 할인가 100,000원 (49%, 스토어 실시간 대조)" },
    { pattern: "1년\\s*무상|12개월\\s*무상", level: "warn", reason: "코지비트 본품 품질보증 무상 A/S 기준(6개월 vs 12개월) 스마트스토어 공지와 반드시 일치 확인 필요 (미니는 A/S 없음)", replace: "본품 6개월 무상 A/S (수령 14일 이후 접수) · 미니 A/S 없음" },
    { pattern: "고속\\s*충전|PD\\s*충전", level: "warn", reason: "고속 충전기 사용 시 고장·충전 불량 원인이 됨", replace: "저속 충전기(DC 5V / 1A) 및 동봉 정품 마그네틱 케이블 사용" }
  ],
  globalChecklist: [
    { id: "gc1", done: true, text: "[한국·글로벌 공통] 치료(Cure/Treat)·통증 완화(Pain Relief) 등 의료기기(FDA 510(k)/식약처) 오인 문구 전면 배제" },
    { id: "gc2", done: true, text: "[12/26 본사 승인] 한국 상세페이지 내 ‘코지마 코지비트 글로벌(미국 아마존·틱톡샵 등) 진출 추진’ 신뢰 소구 활용 가능" },
    { id: "gc3", done: false, text: "[1·2팀 × 5·6팀 협업] 아마존 레딧 5만 건 리서치에서 도출된 글로벌 EMS 소비자 FAQ·우려사항을 국내 FAQ 섹션과 교차 반영 (~12/31)" },
    { id: "gc4", done: false, text: "[안전 고지 통일] 심박조율기 등 체내 이식형 전자의료기기 사용자·임신 초기 사용 금지 문구를 한/영 마스터 가이던스로 표준화" },
    { id: "gc5", done: false, text: "[시니어 디자이너 요청 전 검수] 본사 제출용 ‘마스터 페이지 1개’의 모든 카피·수치·B컷 제외 여부 최종 게이트 통과" }
  ],
  meetings: [
    {
      date: "2026-12-26 (토) 09:06",
      title: "복정제형 코지비트 1~6팀 전체 통합 미팅 (본사 총괄 PM · 박정근 PD)",
      link: "https://clovanote.naver.com/s/iti7S4qQwseZ2iK2TzKMjZS",
      bullets: [
        "본사 내부 평가 극찬: 각 팀 시안·리서치 수준이 기대 이상이라 단순 과제가 아닌 실제 매출·실무 채택 방향으로 확정.",
        "12/28(월) 중간 보고 부담 완화: 월요일 제출은 현재까지의 성과와 시안 갈무리로 충분하며, 4주차부터는 실제 페이지 연결·유튜브/쿠팡 연계 등 ‘실매출 기여’에 집중.",
        "‘일부 공개(비공개 링크)’ 결제 상세페이지 개방: 검색 비노출 결제 상세페이지를 본사에서 열어주어 PoC 중계페이지 → 실제 결제까지 자유도 높게 퍼널 연결 가능.",
        "본사 시니어 디자이너 지원 원칙: 산발적 개별 요청 금지! 팀에서 통합한 ‘마스터 페이지 딱 1개’만 공식 요청하고, 테스트용 중계페이지는 팀이 직접 운영.",
        "크로스오버 협업 & 공용 슬랙 채널: 국내 상세(1·2팀) × 글로벌(5·6팀)이 한국·글로벌 통합 EMS 가이던스 공동 도출(~12/31), 한국 페이지 내 ‘글로벌 진출’ 소구 허용. 통합 채널(‘복정제형 광장’) 개설 요청 완료.",
        "⚠️ 필수 주의: 본사 PM님도 공유 지식베이스(MCP kb_work_log)를 직접 열람하며 팀원별 기여도를 보고 계시므로 전원 작업로그 기록 필수!"
      ]
    },
    {
      date: "2026-12-17 (목) 14:00",
      title: "복정제형(코지마) 마포 본사 오프라인 미팅 (코지마 팀장님 · 최아라 시니어 디자이너 · 박정근 PD)",
      link: "https://docs.google.com/spreadsheets/d/1eAfmTbtT04PVYe1woIGLQpbh_zI0-i1qagErUODNsVs/edit?usp=sharing",
      bullets: [
        "실물 대여 확정: 팀당 코지비트 본품 2개 + 미니 2개(총 4개, 1팀 대표 수령 김소영 님), 종료 시 전량 반납.",
        "1팀 시안 핵심 피드백: ① 첫 히어로에 몸에 붙인 장면이 직관적으로 보여야 함, ② 중장년·주부 고려해 작은 글씨 키우고 자잘한 텍스트 덜어내기, ③ 대여 실물 촬영 + AI 고도화 적극 활용, ④ 유입 썸네일 다수 시안 필수.",
        "정량 검증 구조: 네이버 스마트스토어 내부 스크롤 계측 불가 → 중계 페이지 + GA4로 스크롤 깊이 및 중간 CTA(2·3·4번) 클릭 반응 실측.",
        "비교 기준: 경쟁사 과도한 비방 금지(타사 최대 2개 또는 일반 마사지건 대비 자사 강점 중심으로 깔끔하게 압축)."
      ]
    },
    {
      date: "2026-12-14 (월) 공식 회신",
      title: "본사 사전 질의 공식 회신 가이드라인 핵심 수치 & 에셋 주의사항",
      link: "https://drive.google.com/drive/folders/1Wqu6eFjZWd4bxNnlrCSlyi7loIL5G0CA?usp=sharing",
      bullets: [
        "스마트스토어 현황(6~11월 본품): 월평균 유입 107,506명 / 전환율 6월 0.30% → 8~11월 평균 0.05% 고착화 / 11월 객단가 지수 113 하락에도 반등 없음 → 할인보다 ‘구매 가치 정당화 + 체험감 전달’이 핵심.",
        "반품 사유 비중: 단순변심 46.5% vs 불량 53.5% (실제 불량보다 충전·부착 미숙 오인이 많아 1분 퀵 가이드·구성품 명확화·A/S 안내 필수).",
        "내부 디자인 심의·승인 리드타임: 최소 3영업일 소요 (일정 역산 필수).",
        "⚠️ 본사 공식 에셋(441컷) 함정 주의: cozybeat_v1/코지비트 모델컷_7.jpg는 실제 착용 제품이 ‘미니’이므로 본품 혼용 금지! november_shoot 내 스태프 손끝 노출 B컷(0455~0458, 0472) 제외."
      ]
    }
  ]
};

