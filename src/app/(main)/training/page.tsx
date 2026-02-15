"use client";

import { useState } from "react";
import { useUser } from "@clerk/nextjs";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import {
  Calendar,
  Footprints,
  ChevronDown,
  ChevronRight,
  Check,
  Loader2,
  RefreshCw,
  AlertTriangle,
  Zap,
  Timer,
  Mountain,
  Bike,
  Moon,
  Heart,
} from "lucide-react";
import { cn } from "@/lib/utils";

const sessionTypeConfig: Record<string, { color: string; icon: typeof Zap; label: string }> = {
  "Easy Run": { color: "text-easy bg-easy/10 border-easy/30", icon: Heart, label: "Easy" },
  "Interval Training": { color: "text-interval bg-interval/10 border-interval/30", icon: Zap, label: "Intervals" },
  "Tempo Run": { color: "text-tempo bg-tempo/10 border-tempo/30", icon: Timer, label: "Tempo" },
  "Long Run": { color: "text-long-run bg-long-run/10 border-long-run/30", icon: Mountain, label: "Long Run" },
  "Cross Training": { color: "text-cross-train bg-cross-train/10 border-cross-train/30", icon: Bike, label: "Cross" },
  "Rest Day": { color: "text-rest bg-rest/10 border-rest/30", icon: Moon, label: "Rest" },
  "Active Recovery": { color: "text-rest bg-rest/10 border-rest/30", icon: Moon, label: "Recovery" },
};

function getSessionConfig(type: string) {
  return sessionTypeConfig[type] || sessionTypeConfig["Easy Run"];
}

interface Session {
  _id: string;
  week: number;
  day: number;
  dayOfWeek: string;
  sessionType: string;
  title: string;
  description: string;
  durationMinutes?: number;
  distanceKm?: number;
  targetPaceMin?: string;
  targetPaceMax?: string;
  isRestDay: boolean;
  completed: boolean;
}

export default function TrainingPage() {
  const { user } = useUser();
  const convexUser = useQuery(
    api.users.getByClerkId,
    user?.id ? { clerkId: user.id } : "skip"
  );
  const assessment = useQuery(
    api.assessments.getByUserId,
    convexUser?._id ? { userId: convexUser._id } : "skip"
  );
  const trainingPlan = useQuery(
    api.trainingPlans.getActiveByUserId,
    convexUser?._id ? { userId: convexUser._id } : "skip"
  );
  const sessions = useQuery(
    api.trainingSessions.getByPlanId,
    trainingPlan?._id ? { planId: trainingPlan._id } : "skip"
  ) as Session[] | undefined;

  const createPlan = useMutation(api.trainingPlans.create);
  const createSessions = useMutation(api.trainingSessions.createBatch);
  const markCompleted = useMutation(api.trainingSessions.markCompleted);

  const [generating, setGenerating] = useState(false);
  const [expandedWeeks, setExpandedWeeks] = useState<Set<number>>(new Set([1]));
  const [showRegenConfirm, setShowRegenConfirm] = useState(false);

  if (!convexUser || assessment === undefined) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Footprints className="w-10 h-10 text-primary animate-pulse" />
      </div>
    );
  }

  const currentWeek = trainingPlan?.currentWeek || 1;

  const toggleWeek = (week: number) => {
    const next = new Set(expandedWeeks);
    if (next.has(week)) next.delete(week);
    else next.add(week);
    setExpandedWeeks(next);
  };

  const handleGenerate = async () => {
    if (!assessment || !convexUser) return;
    setGenerating(true);

    try {
      const response = await fetch("/api/ai/generate-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          runnerLevel: assessment.runnerLevel,
          runningGoal: assessment.runningGoal,
          trainingDaysPerWeek: assessment.trainingDaysPerWeek,
          totalWeeks: assessment.recommendedPlanWeeks || 12,
          estimatedPace: assessment.estimatedPace,
          activityLevel: assessment.activityLevel,
          runningExperience: assessment.runningExperience,
          runningSurface: assessment.runningSurface,
          injuries: assessment.injuries,
          preferredTime: assessment.preferredTime,
        }),
      });

      if (!response.ok) throw new Error("Plan generation failed");

      const { sessions: generatedSessions } = await response.json();

      const today = new Date().toISOString().split("T")[0];
      const planId = await createPlan({
        userId: convexUser._id,
        assessmentId: assessment._id,
        goal: assessment.runningGoal,
        totalWeeks: assessment.recommendedPlanWeeks || 12,
        startDate: today,
        targetDate: assessment.targetDate || undefined,
      });

      const batchSize = 50;
      for (let i = 0; i < generatedSessions.length; i += batchSize) {
        const batch = generatedSessions.slice(i, i + batchSize).map(
          (s: {
            week: number;
            day: number;
            dayOfWeek: string;
            sessionType: string;
            title: string;
            description: string;
            durationMinutes?: number;
            distanceKm?: number;
            targetPaceMin?: string;
            targetPaceMax?: string;
            isRestDay: boolean;
          }) => ({
            planId,
            userId: convexUser._id,
            week: s.week,
            day: s.day,
            dayOfWeek: s.dayOfWeek,
            sessionType: s.sessionType,
            title: s.title,
            description: s.description,
            durationMinutes: s.durationMinutes || undefined,
            distanceKm: s.distanceKm || undefined,
            targetPaceMin: s.targetPaceMin || undefined,
            targetPaceMax: s.targetPaceMax || undefined,
            isRestDay: s.isRestDay,
          })
        );
        await createSessions({ sessions: batch });
      }

      setExpandedWeeks(new Set([1]));
    } catch (error) {
      console.error("Failed to generate plan:", error);
    } finally {
      setGenerating(false);
      setShowRegenConfirm(false);
    }
  };

  const handleToggleComplete = async (session: Session) => {
    if (!session.completed) {
      await markCompleted({ sessionId: session._id as any });
    }
  };

  // Group sessions by week
  const sessionsByWeek = new Map<number, Session[]>();
  if (sessions) {
    for (const s of sessions) {
      if (!sessionsByWeek.has(s.week)) sessionsByWeek.set(s.week, []);
      sessionsByWeek.get(s.week)!.push(s);
    }
    for (const [, weekSessions] of sessionsByWeek) {
      weekSessions.sort((a, b) => a.day - b.day);
    }
  }

  const totalWeeks = trainingPlan?.totalWeeks || 0;
  const currentWeekSessions = sessionsByWeek.get(currentWeek) || [];
  const completedThisWeek = currentWeekSessions.filter((s) => s.completed).length;
  const runnableThisWeek = currentWeekSessions.filter((s) => !s.isRestDay).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-[family-name:var(--font-space-grotesk)]">
          Training Plan
        </h1>
        <p className="text-text-secondary text-sm mt-1">
          Your personalized week-by-week running plan
        </p>
      </div>

      {generating && (
        <div className="bg-surface rounded-2xl p-8 border border-border text-center">
          <Loader2 className="w-10 h-10 text-primary animate-spin mx-auto mb-4" />
          <h2 className="text-lg font-semibold font-[family-name:var(--font-space-grotesk)] mb-2">
            Generating Your Plan...
          </h2>
          <p className="text-text-secondary text-sm max-w-sm mx-auto">
            Your AI coach is building a personalized {assessment?.recommendedPlanWeeks || 12}-week
            training program. This may take a moment.
          </p>
        </div>
      )}

      {!trainingPlan && !generating && (
        <div className="bg-surface rounded-2xl p-8 border border-border text-center">
          <Calendar className="w-12 h-12 text-text-muted mx-auto mb-4" />
          <h2 className="text-lg font-semibold font-[family-name:var(--font-space-grotesk)] mb-2">
            No Training Plan Yet
          </h2>
          <p className="text-text-secondary text-sm max-w-sm mx-auto mb-6">
            Generate your personalized training plan based on your assessment results.
            Your AI coach will create a week-by-week program tailored just for you.
          </p>
          <button
            onClick={handleGenerate}
            className="px-6 py-3 bg-primary text-background font-semibold text-sm rounded-xl hover:bg-primary-hover"
          >
            Generate My Training Plan
          </button>
        </div>
      )}

      {trainingPlan && !generating && (
        <>
          {/* Plan Overview */}
          <div className="bg-surface rounded-2xl p-5 border border-border">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold font-[family-name:var(--font-space-grotesk)]">
                  {trainingPlan.goal}
                </h2>
                <p className="text-text-secondary text-sm">
                  Week {currentWeek} of {totalWeeks}
                </p>
              </div>
              <button
                onClick={() => setShowRegenConfirm(true)}
                className="flex items-center gap-1.5 text-xs text-text-muted hover:text-secondary"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Regenerate
              </button>
            </div>
            <div className="w-full h-2 bg-border rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-500"
                style={{ width: `${(currentWeek / totalWeeks) * 100}%` }}
              />
            </div>
            <div className="mt-3 text-sm text-text-secondary">
              This week: {completedThisWeek} of {runnableThisWeek} workouts done
            </div>
          </div>

          {showRegenConfirm && (
            <div className="bg-surface rounded-2xl p-5 border border-secondary/50">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium">Regenerate Training Plan?</p>
                  <p className="text-text-secondary text-xs mt-1">
                    This will replace your current plan and reset all progress.
                  </p>
                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={handleGenerate}
                      className="px-4 py-2 bg-secondary text-background text-xs font-medium rounded-lg hover:bg-secondary-hover"
                    >
                      Yes, Regenerate
                    </button>
                    <button
                      onClick={() => setShowRegenConfirm(false)}
                      className="px-4 py-2 bg-surface-hover text-text-secondary text-xs font-medium rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Week Accordion */}
          <div className="space-y-3">
            {Array.from({ length: totalWeeks }, (_, i) => i + 1).map((week) => {
              const weekSessions = sessionsByWeek.get(week) || [];
              const isExpanded = expandedWeeks.has(week);
              const isCurrent = week === currentWeek;
              const weekCompleted = weekSessions.filter((s) => s.completed).length;
              const weekTotal = weekSessions.filter((s) => !s.isRestDay).length;
              const allDone = weekTotal > 0 && weekCompleted >= weekTotal;

              return (
                <div
                  key={week}
                  className={cn(
                    "bg-surface rounded-2xl border overflow-hidden",
                    isCurrent ? "border-primary/40" : "border-border"
                  )}
                >
                  <button
                    onClick={() => toggleWeek(week)}
                    className="w-full flex items-center justify-between p-4 text-left hover:bg-surface-hover"
                  >
                    <div className="flex items-center gap-3">
                      {allDone ? (
                        <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center">
                          <Check className="w-4 h-4 text-primary" />
                        </div>
                      ) : (
                        <div
                          className={cn(
                            "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold",
                            isCurrent ? "bg-primary text-background" : "bg-border text-text-muted"
                          )}
                        >
                          {week}
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-medium">
                          Week {week}
                          {isCurrent && (
                            <span className="ml-2 text-xs text-primary font-normal">Current</span>
                          )}
                        </p>
                        <p className="text-xs text-text-muted">
                          {weekCompleted}/{weekTotal} workouts completed
                        </p>
                      </div>
                    </div>
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-text-muted" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-text-muted" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-4 space-y-2">
                      {weekSessions.map((session) => {
                        const config = getSessionConfig(session.sessionType);
                        const Icon = config.icon;
                        return (
                          <div
                            key={session._id}
                            className={cn(
                              "flex items-start gap-3 p-3 rounded-xl border",
                              session.completed
                                ? "bg-primary/5 border-primary/20"
                                : "bg-background border-border"
                            )}
                          >
                            <button
                              onClick={() => handleToggleComplete(session)}
                              disabled={session.isRestDay}
                              className={cn(
                                "w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5",
                                session.completed
                                  ? "bg-primary border-primary"
                                  : session.isRestDay
                                    ? "border-border/50 cursor-default"
                                    : "border-border hover:border-primary"
                              )}
                            >
                              {session.completed && (
                                <Check className="w-3.5 h-3.5 text-background" />
                              )}
                            </button>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-xs text-text-muted">{session.dayOfWeek}</span>
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border",
                                    config.color
                                  )}
                                >
                                  <Icon className="w-3 h-3" />
                                  {config.label}
                                </span>
                              </div>
                              <p
                                className={cn(
                                  "text-sm font-medium",
                                  session.completed && "line-through text-text-muted"
                                )}
                              >
                                {session.title}
                              </p>
                              <p className="text-xs text-text-muted mt-0.5">{session.description}</p>
                              {!session.isRestDay && (
                                <div className="flex gap-3 mt-2 text-xs text-text-secondary">
                                  {session.durationMinutes && <span>{session.durationMinutes} min</span>}
                                  {session.distanceKm && <span>{session.distanceKm} km</span>}
                                  {session.targetPaceMin && session.targetPaceMax && (
                                    <span>{session.targetPaceMin}-{session.targetPaceMax}/km</span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
