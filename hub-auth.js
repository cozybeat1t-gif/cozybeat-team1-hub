// 대시보드 입장 비밀번호 확인 (비밀번호는 Vercel 환경변수 HUB_PASSWORD 에만 저장)
export const COOKIE = "t1hub";

export async function tokenFor(password) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("t1hub-v1:" + password));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}

export async function isAllowed(cookieHeader, keyHeader) {
  const pw = process.env.HUB_PASSWORD || "";
  if (!pw) return false;
  if (keyHeader && (await tokenFor(keyHeader)) === (await tokenFor(pw))) return true;
  const m = String(cookieHeader || "").match(new RegExp("(?:^|;\\s*)" + COOKIE + "=([a-f0-9]{64})"));
  return Boolean(m) && m[1] === (await tokenFor(pw));
}
