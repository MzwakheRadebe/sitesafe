"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast-store";

/** Redirect to /login if no JWT in localStorage. Call from any client page. */
export function useRequireAuth() {
  const router = useRouter();
  useEffect(() => {
    if (typeof window !== "undefined" && !localStorage.getItem("ss_access")) {
      router.replace("/login");
    }
  }, [router]);
}

/**
 * Sign out the current user.
 *
 * We do a HARD navigation (window.location.href) instead of router.replace.
 * Reason: React Query keeps a per-tab cache of every API response. If we just
 * soft-navigate, the next user logging in sees the previous user's cached
 * pages until each query restales. A hard reload throws away the JS heap and
 * starts the QueryClient empty.
 *
 * The flash of a toast just before reload is intentional — toast-store keeps
 * the message in memory long enough for the user to see "Signed out" before
 * the page hard-reloads to /login.
 */
export function logout(_router: ReturnType<typeof useRouter>) {
  if (typeof window === "undefined") return;
  localStorage.removeItem("ss_access");
  localStorage.removeItem("ss_refresh");
  toast.success("Signed out", "See you next time.");
  // Tiny delay so the toast paints before the hard reload nukes the page.
  setTimeout(() => { window.location.href = "/"; }, 350);
}
