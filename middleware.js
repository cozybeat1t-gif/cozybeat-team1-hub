import { isAllowed } from "./hub-auth.js";

const OG_HEAD = `<meta name="description" content="노션·슬랙 공지 연동 · 1~5차 A/B 실시간 GA4 비교 · 리뷰 심의 검수 · 중계페이지 공동 에디터 (1팀 전용)"><meta name="theme-color" content="#f7f7f5"><link rel="icon" type="image/png" href="/favicon.png"><link rel="apple-touch-icon" href="/favicon.png"><meta property="og:type" content="website"><meta property="og:site_name" content="COZYBEAT Team 1"><meta property="og:locale" content="ko_KR"><meta property="og:url" content="https://cozybeat-team1-hub.vercel.app/"><meta property="og:title" content="⚡ 코지비트 1팀 통합 대시보드"><meta property="og:description" content="노션·슬랙 공지 연동 · 1~5차 A/B 실시간 GA4 비교 · 리뷰 심의 검수 · 중계페이지 공동 에디터 (1팀 전용)"><meta property="og:image" content="https://cozybeat-team1-hub.vercel.app/og-card.png?v=1"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="코지비트 1팀 통합 대시보드 미리보기"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="⚡ 코지비트 1팀 통합 대시보드"><meta name="twitter:description" content="노션·슬랙 공지 연동 · 1~5차 A/B 실시간 GA4 비교 · 리뷰 심의 검수 · 중계페이지 공동 에디터 (1팀 전용)"><meta name="twitter:image" content="https://cozybeat-team1-hub.vercel.app/og-card.png?v=1">`;

const page = (msg, status) => new Response(`<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>⚡ 코지비트 1팀 통합 대시보드</title>${OG_HEAD}<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f7f7f5;font-family:Pretendard,'Malgun Gothic',sans-serif;color:#37352f}form{background:#fff;border:1px solid #e6e6e3;border-radius:12px;padding:32px;width:280px}h1{font-size:19px;margin:0 0 6px}p{font-size:14px;margin:0 0 16px;color:#6b6a66}input,button{width:100%;box-sizing:border-box;font-size:16px;padding:11px;border-radius:8px;border:1px solid #d6d5d1}button{margin-top:10px;background:#2383e2;border:0;color:#fff;font-weight:700;cursor:pointer}</style></head><body><form method="post" action="/api/login"><h1>코지비트 1팀 대시보드</h1><p>${msg}</p><input type="password" name="password" aria-label="비밀번호" placeholder="비밀번호" autocomplete="current-password" autofocus required><button>들어가기</button></form></body></html>`, {
  status,
  headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" }
});

export default async function middleware(request) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "");
  const pass = () => new Response(null, { headers: { "x-middleware-next": "1" } });

  // 비밀번호 확인 창구 + 중계 페이지의 방문 기록 보내기 + 공유 미리보기(OG 이미지·파비콘) + Vercel 분석 스크립트는 열어 둠
  if (path === "/api/login") return pass();
  if (path.startsWith("/_vercel/")) return pass();
  if (path === "/api/events" && (request.method === "POST" || request.method === "OPTIONS")) return pass();
  if ((path === "/og-card.png" || path === "/favicon.png") && (request.method === "GET" || request.method === "HEAD")) return pass();

  if (await isAllowed(request.headers.get("cookie"), request.headers.get("x-hub-key"))) return pass();

  if (path.startsWith("/api/")) {
    return new Response(JSON.stringify({ ok: false, error: "로그인이 필요해요" }), {
      status: 401, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
    });
  }
  if (!process.env.HUB_PASSWORD) return page("아직 비밀번호가 설정되지 않았어요. Vercel 환경변수 HUB_PASSWORD를 넣어 주세요.", 503);
  const isWrong = url.searchParams.has("wrong");
  const isRootGet = path === "" && !isWrong && (request.method === "GET" || request.method === "HEAD");
  return page(isWrong ? "비밀번호가 맞지 않아요. 다시 입력해 주세요." : "팀 비밀번호를 입력해 주세요.", isRootGet ? 200 : 401);
}
