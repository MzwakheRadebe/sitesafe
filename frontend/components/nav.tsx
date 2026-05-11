"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { LayoutDashboard, Users, MapPin, ClipboardCheck, FileText, Shield, Settings, LogOut, User as UserIcon, Inbox, UserCog } from "lucide-react";

import { api } from "@/lib/api";
import { logout } from "@/lib/auth";
import { cn } from "@/lib/utils";

interface Me {
  id: string;
  email: string;
  full_name: string;
  roles: string[];
}

// Roles that get full office-staff access (mirrors backend IsSafetyStaff)
const SAFETY_STAFF = ["company_admin", "safety_officer", "site_manager", "site_rep"];

interface NavItem { href: string; label: string; icon: any; allow: string[]; }
const items: NavItem[] = [
  { href: "/triage",    label: "Triage",    icon: LayoutDashboard, allow: SAFETY_STAFF },
  { href: "/workers",   label: "Workers",   icon: Users,           allow: SAFETY_STAFF },
  { href: "/sites",     label: "Sites",     icon: MapPin,          allow: SAFETY_STAFF },
  { href: "/permits",   label: "Permits",   icon: ClipboardCheck,  allow: [...SAFETY_STAFF, "supervisor"] },
  { href: "/approvals", label: "Approvals", icon: Inbox,           allow: SAFETY_STAFF },
  { href: "/reports",   label: "Reports",   icon: FileText,        allow: SAFETY_STAFF },
  { href: "/team",      label: "Team",      icon: UserCog,         allow: ["company_admin", "site_manager"] },
  { href: "/audit",     label: "Audit log", icon: Shield,          allow: SAFETY_STAFF },
  { href: "/settings",  label: "Settings",  icon: Settings,        allow: SAFETY_STAFF },
];

export function Nav() {
  const path = usePathname();
  const router = useRouter();

  const { data: me } = useQuery<Me>({
    queryKey: ["auth", "me"],
    queryFn: () => api<Me>("/auth/me/"),
    retry: false,
  });

  const primaryRole = me?.roles?.[0]?.replace(/_/g, " ") ?? "";

  return (
    <nav className="flex flex-col w-56 border-r border-gray-200 bg-white">
      <div className="p-3">
        <Link href="/triage" className="block py-2">
          <div className="group inline-block">
            <div className="relative overflow-hidden rounded-md ring-1 ring-black/5 shadow-md
                            transition-all duration-300 ease-out
                            group-hover:shadow-lg group-hover:-translate-y-0.5">
              <Image src="/photos/minimal_logo_2.png" alt="SiteSafe — HSE Compliance"
                     width={1200} height={675}
                     className="h-14 w-auto block transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                     priority />
              <div className="pointer-events-none absolute inset-0"
                   style={{ boxShadow: "inset 0 0 12px rgba(0,0,0,0.18)" }} />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px]"
                   style={{ background: "linear-gradient(90deg, transparent, #9A3412, transparent)" }} />
            </div>
          </div>
        </Link>
        <div className="flex flex-col gap-1 mt-2">
          {items
            .filter(i => (me?.roles ?? []).some((r: string) => i.allow.includes(r)))
            .map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href}
                className={cn("flex items-center gap-2 px-3 py-2 rounded-md text-sm",
                  path?.startsWith(href) ? "bg-gray-900 text-white" : "hover:bg-gray-100")}>
                <Icon className="h-4 w-4" /> {label}
              </Link>
            ))}
        </div>
      </div>

      {/* User block pinned to bottom */}
      <div className="mt-auto border-t border-gray-200 p-3">
        {me ? (
          <>
            <div className="flex items-center gap-2 px-1 py-1.5">
              <div className="h-8 w-8 rounded-full bg-gray-900 text-white grid place-items-center text-xs font-semibold">
                {me.full_name?.[0]?.toUpperCase() ?? me.email[0].toUpperCase()}
              </div>
              <div className="flex-1 overflow-hidden">
                <div className="text-sm font-medium truncate">{me.full_name || me.email}</div>
                <div className="text-xs text-gray-500 truncate capitalize">{primaryRole || me.email}</div>
              </div>
            </div>
            <button onClick={() => logout(router)}
              className="mt-2 flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-gray-100">
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </>
        ) : (
          <Link href="/login" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-gray-100">
            <UserIcon className="h-4 w-4" /> Sign in
          </Link>
        )}
      </div>
    </nav>
  );
}
