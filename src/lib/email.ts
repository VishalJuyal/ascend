import { createHmac, timingSafeEqual } from "node:crypto";

// Email goes through Resend (free: 100 a day, 3,000 a month), from EMAIL_FROM on its verified domain. Off without
// RESEND_API_KEY, EMAIL_FROM and EMAIL_SECRET (which signs the stop links).
export const emailOn = () => !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM && process.env.EMAIL_SECRET);

const sign = (id: string) => createHmac("sha256", process.env.EMAIL_SECRET!).update(`weekly:${id}`).digest("base64url");
/** Links that stop the weekly report for one member without signing in: the page that asks, and the one-click POST
 * that mail apps call from their own Unsubscribe button. */
export function stopLinks(site: string, id: string) {
  const q = `u=${id}&t=${sign(id)}`;
  return { page: `${site}/email/stop?${q}`, oneClick: `${site}/api/email/stop?${q}` };
}
export function validStop(id: string, token: string) {
  const [a, b] = [Buffer.from(sign(id)), Buffer.from(token)];
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function sendEmail(m: { to: string; subject: string; html: string; text: string; oneClick: string }) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM, to: m.to, subject: m.subject, html: m.html, text: m.text,
      headers: { "List-Unsubscribe": `<${m.oneClick}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    }),
  });
  if (!res.ok) console.error("Email not sent", res.status, (await res.text()).slice(0, 300));
  return res.ok;
}
