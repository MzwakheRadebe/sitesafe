"use client";
import { Nav } from "@/components/nav";
import { Toaster } from "@/components/ui/toaster";
import { useRequireAuth } from "@/lib/auth";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  useRequireAuth();
  return (
    <div className="flex h-screen">
      <Nav />
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto p-6">{children}</div>
      </main>
      <Toaster />
    </div>
  );
}
