"use client";

import { useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { PaywallOverlay, TrialBanner } from "./paywall";
import {
  hasAccess,
  shouldShowTrialBanner,
  getTrialDaysRemaining,
} from "@/lib/subscription";
import { ReactNode } from "react";

export function SubscriptionGuard({ children }: { children: ReactNode }) {
  const { user } = useUser();
  const convexUser = useQuery(
    api.users.getByClerkId,
    user?.id ? { clerkId: user.id } : "skip"
  );

  // While loading, just show children (no flash)
  if (!convexUser) return <>{children}</>;

  const status = convexUser.subscriptionStatus as
    | "trial"
    | "active"
    | "expired"
    | "cancelled"
    | undefined;
  const trialStart = convexUser.trialStartDate;
  const access = hasAccess(status, trialStart);
  const showBanner = shouldShowTrialBanner(trialStart);
  const daysRemaining = getTrialDaysRemaining(trialStart);

  return (
    <>
      {showBanner && status !== "active" && (
        <div className="mb-4">
          <TrialBanner daysRemaining={daysRemaining} />
        </div>
      )}
      {!access && <PaywallOverlay />}
      {children}
    </>
  );
}
