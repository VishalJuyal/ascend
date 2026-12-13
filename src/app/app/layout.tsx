import { redirect } from "next/navigation";
import { AppNav } from "@/components/app-nav";
import { currentUser } from "@/lib/supabase/server";

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const { user } = await currentUser();
  if (!user) redirect("/start");
  return (
    <div className="flex flex-1 flex-col">
      <main className="mx-auto w-full max-w-md flex-1 px-5 pb-28 pt-6">{children}</main>
      <AppNav />
    </div>
  );
}
