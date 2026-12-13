import { AppNav } from "./_components/app-nav";
import { OfflineBanner } from "./_components/offline-banner";

// No awaits here, so loading.tsx shows at once. Each page checks the session through appData().
export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex flex-1 flex-col">
      <OfflineBanner />
      <main className="mx-auto w-full max-w-md flex-1 px-5 pb-28 pt-6">{children}</main>
      <AppNav />
    </div>
  );
}
