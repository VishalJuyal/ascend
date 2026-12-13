import { ImageResponse } from "next/og";

// PNG versions of the mark for the home-screen app and notifications (those can't use SVG).
const ICONS: Record<string, { size: number; maskable?: boolean; badge?: boolean }> = {
  "192.png": { size: 192 },
  "512.png": { size: 512 },
  "maskable.png": { size: 512, maskable: true },
  "apple.png": { size: 180, maskable: true },
  "badge.png": { size: 96, badge: true },
};

export const generateStaticParams = () => Object.keys(ICONS).map((name) => ({ name }));

export async function GET(_: Request, { params }: RouteContext<"/icons/[name]">) {
  const icon = ICONS[(await params).name];
  if (!icon) return new Response("Not found", { status: 404 });
  const { size, maskable, badge } = icon;
  // Bars from the 32-unit SVG mark; maskable icons keep them inside the safe zone.
  const k = (size / 32) * (maskable ? 0.72 : 1);
  const bar = (x: number, h: number) => (
    <div style={{ position: "absolute", left: (maskable ? size * 0.14 : 0) + x * k, bottom: (maskable ? size * 0.14 : 0) + 7 * k,
      width: 5 * k, height: h * k, borderRadius: 1.5 * k, background: badge ? "#fff" : "#14161A" }} />
  );
  return new ImageResponse(
    (
      <div style={{ width: size, height: size, display: "flex", position: "relative",
        background: badge ? "transparent" : "#C6F432", borderRadius: maskable || badge ? 0 : 9 * k }}>
        {bar(7, 7)}
        {bar(13.5, 12)}
        {bar(20, 18)}
      </div>
    ),
    { width: size, height: size },
  );
}
