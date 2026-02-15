"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import {
  Home,
  Calendar,
  Plus,
  Apple,
  Footprints,
  Flag,
  MessageCircle,
  User,
} from "lucide-react";
import { clsx } from "clsx";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/training", label: "Training Plan", icon: Calendar },
  { href: "/log", label: "Log Run", icon: Plus },
  { href: "/nutrition", label: "Nutrition", icon: Apple },
  { href: "/gear", label: "Gear", icon: Footprints },
  { href: "/race-day", label: "Race Day", icon: Flag },
  { href: "/coach", label: "AI Coach", icon: MessageCircle },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 bg-surface border-r border-border">
      <div className="flex items-center h-16 px-6 border-b border-border">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Footprints className="w-5 h-5 text-background" />
          </div>
          <span className="text-lg font-bold font-[family-name:var(--font-space-grotesk)]">
            StrideAI
          </span>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = pathname.startsWith(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-text-secondary hover:text-text-primary hover:bg-surface-hover"
              )}
            >
              <Icon className="w-5 h-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border">
        <Link
          href="/profile"
          className={clsx(
            "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium",
            pathname.startsWith("/profile")
              ? "bg-primary/10 text-primary"
              : "text-text-secondary hover:text-text-primary hover:bg-surface-hover"
          )}
        >
          <User className="w-5 h-5" />
          Profile & Settings
        </Link>
        <div className="mt-3 px-3">
          <UserButton
            afterSignOutUrl="/sign-in"
            appearance={{
              elements: {
                avatarBox: "w-8 h-8",
              },
            }}
          />
        </div>
      </div>
    </aside>
  );
}
