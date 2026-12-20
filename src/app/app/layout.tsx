import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { AppShell } from "@/components/app-shell";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const initialCollapsed = cookieStore.get("uplix-sidebar")?.value === "collapsed";
  return <AppShell initialCollapsed={initialCollapsed}>{children}</AppShell>;
}
