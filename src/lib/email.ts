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

type Attachment = { filename: string; content: string }; // content in base64

// oneClick: the weekly report's unsubscribe link. Call invites are one-off emails about a booking, so they have none.
export async function sendEmail(m: { to: string; subject: string; html: string; text: string; oneClick?: string; attachments?: Attachment[] }) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM, to: m.to, subject: m.subject, html: m.html, text: m.text, attachments: m.attachments,
      headers: m.oneClick ? { "List-Unsubscribe": `<${m.oneClick}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } : undefined,
    }),
  });
  if (!res.ok) console.error("Email not sent", res.status, (await res.text()).slice(0, 300));
  return res.ok;
}

const icsText = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");
const icsTime = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** A calendar invite for a 30-minute call, so it lands in Google Calendar, Apple Calendar or Outlook with the link. */
export function callInvite(m: { id: string; startsAt: string; title: string; url: string }, now = new Date()) {
  const start = new Date(m.startsAt);
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Ascend//Calls//EN", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${m.id}@ascend`, `DTSTAMP:${icsTime(now)}`, `DTSTART:${icsTime(start)}`, `DTEND:${icsTime(new Date(start.getTime() + 30 * 60_000))}`,
    `SUMMARY:${icsText(m.title)}`, `DESCRIPTION:${icsText(`Join the video call: ${m.url}`)}`, `LOCATION:${icsText(m.url)}`, `URL:${m.url}`,
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
}
