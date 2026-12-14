import { validStop } from "@/lib/email";
import { admin } from "@/lib/supabase/server";

// Turns off one member's weekly report: from the stop page's button, or a mail app's own one-click Unsubscribe.
export async function POST(req: Request) {
  const q = new URL(req.url).searchParams;
  const [id, token] = [q.get("u") ?? "", q.get("t") ?? ""];
  if (!process.env.EMAIL_SECRET || !validStop(id, token)) return new Response("This link doesn't work.", { status: 400 });
  const { error } = await admin().from("profiles").update({ weekly_email: false }).eq("id", id);
  if (error) return new Response("Couldn't stop the emails. Please try again.", { status: 500 });
  if (q.get("from") === "page") return Response.redirect(new URL("/email/stop?done=1", req.url), 303);
  return new Response("Stopped.");
}
