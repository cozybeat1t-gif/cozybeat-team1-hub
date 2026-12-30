import { COOKIE, tokenFor } from "../hub-auth.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  const pw = process.env.HUB_PASSWORD || "";
  const body = typeof req.body === "string" ? Object.fromEntries(new URLSearchParams(req.body)) : (req.body || {});
  const ok = pw && (await tokenFor(String(body.password || ""))) === (await tokenFor(pw));
  if (!ok) {
    await new Promise(r => setTimeout(r, 800));
    res.setHeader("Location", "/?wrong=1");
    return res.status(303).end();
  }
  res.setHeader("Set-Cookie", `${COOKIE}=${await tokenFor(pw)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000`);
  res.setHeader("Location", "/");
  return res.status(303).end();
}
