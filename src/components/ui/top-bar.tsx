"use client";

import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { Footprints, User } from "lucide-react";

export function TopBar() {
  return (
    <header className="sticky top-0 z-40 flex items-center justify-between h-14 px-4 bg-surface/80 backdrop-blur-md border-b border-border md:hidden">
      <Link href="/dashboard" className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
          <Footprints className="w-4 h-4 text-background" />
        </div>
        <span className="text-base font-bold font-[family-name:var(--font-space-grotesk)]">
          StrideAI
        </span>
      </Link>
      <div className="flex items-center gap-3">
        <Link href="/profile" className="text-text-muted hover:text-text-secondary">
          <User className="w-5 h-5" />
        </Link>
        <UserButton
          afterSignOutUrl="/sign-in"
          appearance={{
            elements: {
              avatarBox: "w-8 h-8",
            },
          }}
        />
      </div>
    </header>
  );
}
