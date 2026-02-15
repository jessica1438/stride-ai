"use client";

import { useUser, useClerk } from "@clerk/nextjs";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useRouter } from "next/navigation";
import {
  Footprints,
  User,
  Settings,
  CreditCard,
  LogOut,
  RefreshCw,
  Ruler,
} from "lucide-react";

export default function ProfilePage() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const router = useRouter();

  const convexUser = useQuery(
    api.users.getByClerkId,
    user?.id ? { clerkId: user.id } : "skip"
  );
  const assessment = useQuery(
    api.assessments.getByUserId,
    convexUser?._id ? { userId: convexUser._id } : "skip"
  );
  const updateUnit = useMutation(api.users.updateUnitPreference);

  if (!convexUser || assessment === undefined) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Footprints className="w-10 h-10 text-primary animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-[family-name:var(--font-space-grotesk)]">
          Profile & Settings
        </h1>
      </div>

      {/* Profile Info */}
      <div className="bg-surface rounded-2xl p-5 border border-border">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
            {user?.imageUrl ? (
              <img
                src={user.imageUrl}
                alt="Profile"
                className="w-14 h-14 rounded-full"
              />
            ) : (
              <User className="w-7 h-7 text-primary" />
            )}
          </div>
          <div>
            <p className="font-semibold">{convexUser.name}</p>
            <p className="text-text-secondary text-sm">{convexUser.email}</p>
          </div>
        </div>
      </div>

      {/* Assessment Results */}
      {assessment && (
        <div className="bg-surface rounded-2xl p-5 border border-border">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold font-[family-name:var(--font-space-grotesk)]">
              Assessment Results
            </h2>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-text-secondary">Runner Level</span>
              <span className="text-primary font-medium">
                {assessment.runnerLevel || "Pending"}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-text-secondary">Goal</span>
              <span>{assessment.runningGoal}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-text-secondary">Training Days</span>
              <span>{assessment.trainingDaysPerWeek}/week</span>
            </div>
            {assessment.estimatedPace && (
              <div className="flex justify-between text-sm">
                <span className="text-text-secondary">Est. Pace</span>
                <span>{assessment.estimatedPace}</span>
              </div>
            )}
          </div>
          <button
            onClick={() => router.push("/assessment")}
            className="mt-4 flex items-center gap-2 text-sm text-secondary hover:text-secondary-hover"
          >
            <RefreshCw className="w-4 h-4" />
            Retake Assessment
          </button>
        </div>
      )}

      {/* Unit Preferences */}
      <div className="bg-surface rounded-2xl p-5 border border-border">
        <div className="flex items-center gap-2 mb-3">
          <Ruler className="w-5 h-5 text-text-muted" />
          <h2 className="text-lg font-semibold font-[family-name:var(--font-space-grotesk)]">
            Unit Preferences
          </h2>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() =>
              updateUnit({ userId: convexUser._id, unitPreference: "metric" })
            }
            className={`flex-1 py-2.5 rounded-xl border-2 text-sm font-medium ${
              convexUser.unitPreference === "metric"
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-text-secondary"
            }`}
          >
            Metric (km/kg)
          </button>
          <button
            onClick={() =>
              updateUnit({
                userId: convexUser._id,
                unitPreference: "imperial",
              })
            }
            className={`flex-1 py-2.5 rounded-xl border-2 text-sm font-medium ${
              convexUser.unitPreference === "imperial"
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-text-secondary"
            }`}
          >
            Imperial (mi/lbs)
          </button>
        </div>
      </div>

      {/* Subscription */}
      <div className="bg-surface rounded-2xl p-5 border border-border">
        <div className="flex items-center gap-2 mb-3">
          <CreditCard className="w-5 h-5 text-text-muted" />
          <h2 className="text-lg font-semibold font-[family-name:var(--font-space-grotesk)]">
            Subscription
          </h2>
        </div>
        <div className="flex justify-between text-sm mb-2">
          <span className="text-text-secondary">Status</span>
          <span className="text-primary font-medium capitalize">
            {convexUser.subscriptionStatus || "Trial"}
          </span>
        </div>
        {convexUser.trialStartDate && convexUser.subscriptionStatus !== "active" && (
          <div className="flex justify-between text-sm mb-3">
            <span className="text-text-secondary">Trial started</span>
            <span className="text-text-muted text-xs">
              {new Date(convexUser.trialStartDate).toLocaleDateString()}
            </span>
          </div>
        )}
        {convexUser.subscriptionStatus === "active" ? (
          <p className="text-primary text-xs font-medium">
            You have full access to all features.
          </p>
        ) : (
          <a
            href={process.env.NEXT_PUBLIC_POLAR_CHECKOUT_URL || "#"}
            className="block w-full py-2.5 bg-primary text-background font-semibold text-sm rounded-xl hover:bg-primary-hover text-center mt-2"
          >
            {convexUser.subscriptionStatus === "expired" ? "Resubscribe" : "Subscribe"} — $9.99/mo
          </a>
        )}
      </div>

      {/* Sign Out */}
      <button
        onClick={() => signOut({ redirectUrl: "/sign-in" })}
        className="w-full flex items-center justify-center gap-2 py-3 bg-surface border border-border rounded-2xl text-danger text-sm font-medium hover:bg-surface-hover"
      >
        <LogOut className="w-4 h-4" />
        Sign Out
      </button>
    </div>
  );
}
