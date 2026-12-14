import { ImageResponse } from "next/og";

export const alt = "Ascend: know exactly what to eat today";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Archivo as TTF (the image renderer can't read woff2); Google serves TTF to server requests.
async function archivo(stretch: number, weight: 400 | 800) {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@${stretch},${weight}`)).text();
    const url = css.match(/src: url\((.+?)\) format\('truetype'\)/)?.[1];
    if (!url) return null;
    return { name: weight === 800 ? "Display" : "Text", data: await (await fetch(url)).arrayBuffer(), weight };
  } catch {
    return null; // no network: fall back to the default font rather than fail the build
  }
}

const INK = "#14161A";
const VOLT = "#C6F432";
const MEALS = [
  { slot: "Breakfast", dish: "Veggie omelette + toast", kcal: 450, done: true },
  { slot: "Lunch", dish: "Grilled chicken salad", kcal: 610 },
  { slot: "Snack", dish: "Greek yogurt + berries", kcal: 200 },
  { slot: "Dinner", dish: "Salmon, rice + greens", kcal: 590 },
];

export default async function Image() {
  const fonts = (await Promise.all([archivo(112.5, 800), archivo(100, 400)])).filter((f) => f !== null);
  const bar = (x: number, h: number) => (
    <div style={{ position: "absolute", left: x * 1.75, bottom: 7 * 1.75, width: 5 * 1.75, height: h * 1.75, borderRadius: 3, background: INK }} />
  );
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#fff", padding: 72, fontFamily: "Text", color: INK }}>
        <div style={{ display: "flex", flexDirection: "column", width: 620 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ width: 56, height: 56, borderRadius: 16, background: VOLT, position: "relative", display: "flex" }}>
              {bar(7, 7)}
              {bar(13.5, 12)}
              {bar(20, 18)}
            </div>
            <div style={{ display: "flex", fontFamily: "Display", fontSize: 40 }}>Ascend<span style={{ color: "#5B6068" }}>.ai</span></div>
          </div>
          <div style={{ fontFamily: "Display", fontSize: 84, lineHeight: 1, letterSpacing: -2, marginTop: 64 }}>
            Know exactly what to eat today.
          </div>
          <div style={{ fontSize: 30, lineHeight: 1.35, color: "#5B6068", marginTop: 32 }}>
            A daily meal plan that fits your calories and protein. 3 days free, no card.
          </div>
        </div>

        <div style={{ position: "absolute", right: 72, top: 72, width: 400, display: "flex", flexDirection: "column",
          background: INK, borderRadius: 40, padding: 32, color: "#fff" }}>
          <div style={{ fontFamily: "Display", fontSize: 36 }}>Today</div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 24, fontSize: 20 }}>
            <span style={{ color: "rgba(255,255,255,0.7)" }}>Calories</span>
            <span>450 / 1,850 kcal</span>
          </div>
          <div style={{ display: "flex", height: 10, borderRadius: 5, background: "rgba(255,255,255,0.15)", marginTop: 10 }}>
            <div style={{ width: "24%", borderRadius: 5, background: VOLT }} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 28 }}>
            {MEALS.map((m) => (
              <div key={m.slot} style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
                background: "rgba(255,255,255,0.06)", borderRadius: 20, padding: "12px 20px" }}>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <span style={{ fontSize: 16, color: "rgba(255,255,255,0.6)" }}>{m.slot} · {m.kcal} kcal</span>
                  <span style={{ fontSize: 22, marginTop: 4 }}>{m.dish}</span>
                </div>
                <div style={{ width: 34, height: 34, borderRadius: 17, display: "flex", alignItems: "center", justifyContent: "center",
                  background: m.done ? VOLT : "transparent", border: m.done ? "none" : "2px solid rgba(255,255,255,0.3)",
                }}>
                  {m.done && (
                    <svg width="18" height="18" viewBox="0 0 24 24">
                      <path d="M5 12.5l4.5 4.5L19 7.5" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
