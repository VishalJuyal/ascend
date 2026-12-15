import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";

// Its fallbacks are in globals.css: next/font's one fits body text only, not the wider headings.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", adjustFontFallback: false });

const title = "Ascend: know exactly what to eat today";
const description =
  "Tell us your goal and your body. Get a daily meal plan with recipes that fit your calories and protein, and a reminder an hour before each meal. 3 days free, no card.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: title, template: "%s · Ascend" },
  description,
  applicationName: "Ascend",
  // Set here, next to opengraph-image.tsx, so every page keeps the share image.
  openGraph: { type: "website", siteName: "Ascend", title, description },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
