import { isAllowed } from "./hub-auth.js";

const page = (msg, status) => new Response(`<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>코지비트 1팀</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f7f7f5;font-family:Pretendard,'Malgun Gothic',sans-serif;color:#37352f}form{background:#fff;border:1px solid #e6e6e3;border-radius:12px;padding:32px;width:280px}h1{font-size:19px;margin:0 0 6px}p{font-size:14px;margin:0 0 16px;color:#6b6a66}input,button{width:100%;box-sizing:border-box;font-size:16px;padding:11px;border-radius:8px;border:1px solid #d6d5d1}button{margin-top:10px;background:#2383e2;border:0;color:#fff;font-weight:700;cursor:pointer}</style></head><body><form method="post" action="/api/login"><h1>코지비트 1팀 대시보드</h1><p>${msg}</p><input type="password" name="password" aria-label="비밀번호" placeholder="비밀번호" autocomplete="current-password" autofocus required><button>들어가기</button></form></body></html>`, {
  status,
  headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }
});

export default async function middleware(request) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "");
  const pass = () => new Response(null, { headers: { "x-middleware-next": "1" } });

  // 비밀번호 확인 창구 + 중계 페이지의 방문 기록 보내기는 항상 열어 둠
  if (path === "/api/login") return pass();
  if (path === "/api/events" && (request.method === "POST" || request.method === "OPTIONS")) return pass();

  if (await isAllowed(request.headers.get("cookie"), request.headers.get("x-hub-key"))) return pass();

  if (path.startsWith("/api/")) {
    return new Response(JSON.stringify({ ok: false, error: "로그인이 필요해요" }), {
      status: 401, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
    });
  }
  if (!process.env.HUB_PASSWORD) return page("아직 비밀번호가 설정되지 않았어요. Vercel 환경변수 HUB_PASSWORD를 넣어 주세요.", 503);
  return page(url.searchParams.has("wrong") ? "비밀번호가 맞지 않아요. 다시 입력해 주세요." : "팀 비밀번호를 입력해 주세요.", 401);
}
