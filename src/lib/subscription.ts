export function getTrialDaysRemaining(trialStartDate: number | undefined): number {
  if (!trialStartDate) return 7;
  const elapsed = Date.now() - trialStartDate;
  const daysElapsed = Math.floor(elapsed / (1000 * 60 * 60 * 24));
  return Math.max(0, 7 - daysElapsed);
}

export function isTrialExpired(trialStartDate: number | undefined): boolean {
  return getTrialDaysRemaining(trialStartDate) <= 0;
}

export function shouldShowTrialBanner(trialStartDate: number | undefined): boolean {
  const remaining = getTrialDaysRemaining(trialStartDate);
  return remaining <= 2 && remaining > 0;
}

export type SubscriptionStatus = "trial" | "active" | "expired" | "cancelled";

export function getEffectiveStatus(
  status: SubscriptionStatus | undefined,
  trialStartDate: number | undefined
): SubscriptionStatus {
  if (status === "active") return "active";
  if (status === "cancelled") return "cancelled";
  if (isTrialExpired(trialStartDate)) return "expired";
  return "trial";
}

export function hasAccess(
  status: SubscriptionStatus | undefined,
  trialStartDate: number | undefined
): boolean {
  const effective = getEffectiveStatus(status, trialStartDate);
  return effective === "trial" || effective === "active";
}
