import * as React from "react";
import { TopBar } from "./TopBar";
import { Sidebar } from "./Sidebar";
import type { DatasetProfile } from "@/types/dataset";

interface AppShellProps {
  profile: DatasetProfile | null;
  children: React.ReactNode;
}

export function AppShell({ profile, children }: AppShellProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <TopBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar profile={profile} />
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
