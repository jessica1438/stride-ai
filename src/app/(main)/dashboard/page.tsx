"use client";

import { useUser } from "@clerk/nextjs";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import { Flame, TrendingUp, Calendar, Target, Footprints, ChevronRight, Heart, Zap, Timer, Mountain, Bike, Moon } from "lucide-react";
import { cn, daysUntil } from "@/lib/utils";

const sessionIcons: Record<string, typeof Heart> = {
  "Easy Run": Heart, "Interval Training": Zap, "Tempo Run": Timer,
  "Long Run": Mountain, "Cross Training": Bike, "Rest Day": Moon, "Active Recovery": Moon,
};

const quotes = [
  { text: "The miracle isn't that I finished. The miracle is that I had the courage to start.", author: "John Bingham" },
  { text: "Running is the greatest metaphor for life, because you get out of it what you put into it.", author: "Oprah Winfrey" },
  { text: "A run begins the moment you forget you are running.", author: "Adidas" },
  { text: "The real purpose of running isn't to win a race. It's to test the limits of the human heart.", author: "Bill Bowerman" },
  { text: "Your body will argue that there is no justifiable reason to continue. Your only recourse is to call on your spirit.", author: "Jeff Galloway" },
  { text: "Every run is a great run! Some are just greater than others.", author: "Unknown" },
  { text: "I run because long after my footprints fade, the training will live on in my mind.", author: "Unknown" },
];

interface Session { _id: string; week: number; day: number; dayOfWeek: string; sessionType: string; title: string; description: string; durationMinutes?: number; distanceKm?: number; isRestDay: boolean; completed: boolean; }

export default function DashboardPage() {
  const { user, isLoaded: isClerkLoaded } = useUser();
  const router = useRouter();
  const convexUser = useQuery(api.users.getByClerkId, user?.id ? { clerkId: user.id } : "skip");
  const createUser = useMutation(api.users.create);
  const assessment = useQuery(api.assessments.getByUserId, convexUser?._id ? { userId: convexUser._id } : "skip");
  const trainingPlan = useQuery(api.trainingPlans.getActiveByUserId, convexUser?._id ? { userId: convexUser._id } : "skip");
  const sessions = useQuery(api.trainingSessions.getByPlanId, trainingPlan?._id ? { planId: trainingPlan._id } : "skip") as Session[] | undefined;
  const runLogs = useQuery(api.runLogs.getRecentByUserId, convexUser?._id ? { userId: convexUser._id, limit: 30 } : "skip") as { _id: string; date: string; distanceKm: number; durationSeconds: number }[] | undefined;

  useEffect(() => {
    if (isClerkLoaded && user && convexUser === null) {
      createUser({ clerkId: user.id, name: user.fullName || user.firstName || "Runner", email: user.primaryEmailAddress?.emailAddress || "", imageUrl: user.imageUrl });
    }
  }, [isClerkLoaded, user, convexUser, createUser]);

  useEffect(() => {
    if (convexUser && assessment === null) router.push("/assessment");
  }, [convexUser, assessment, router]);

  const streak = useMemo(() => {
    if (!runLogs || runLogs.length === 0) return 0;
    const dates = new Set(runLogs.map((l) => l.date));
    let count = 0;
    const d = new Date();
    const todayStr = d.toISOString().split("T")[0];
    if (!dates.has(todayStr)) d.setDate(d.getDate() - 1);
    for (let i = 0; i < 365; i++) {
      if (dates.has(d.toISOString().split("T")[0])) { count++; d.setDate(d.getDate() - 1); }
      else break;
    }
    return count;
  }, [runLogs]);

  const dailyQuote = quotes[new Date().getDate() % quotes.length];

  if (!isClerkLoaded || convexUser === undefined || assessment === undefined) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Footprints className="w-10 h-10 text-primary animate-pulse" />
          <p className="text-text-secondary text-sm">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (!assessment) return null;

  const totalRuns = runLogs?.length || 0;
  const totalDistanceKm = runLogs?.reduce((sum: number, log: { distanceKm: number }) => sum + log.distanceKm, 0) || 0;
  const currentWeek = trainingPlan?.currentWeek || 1;
  const dayOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][new Date().getDay()];
  const todaySession = sessions?.find((s) => s.dayOfWeek === dayOfWeek && s.week === currentWeek);
  const currentWeekSessions = sessions?.filter((s) => s.week === currentWeek) || [];
  const weekRunnable = currentWeekSessions.filter((s) => !s.isRestDay);
  const weekCompleted = currentWeekSessions.filter((s) => s.completed);
  const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const fullWeekDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const todayIdx = fullWeekDays.indexOf(dayOfWeek);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-[family-name:var(--font-space-grotesk)]">
          Welcome back, {assessment.name.split(" ")[0]}
        </h1>
        <p className="text-text-secondary text-sm mt-1">{assessment.runnerLevel || "Beginner"} Runner</p>
      </div>

      {/* Today's Session */}
      <div className="bg-surface rounded-2xl p-5 border border-border">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold font-[family-name:var(--font-space-grotesk)]">Today&apos;s Session</h2>
          <span className="text-xs text-text-muted">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}</span>
        </div>
        {todaySession ? (
          <div className="bg-background rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              {(() => { const Icon = sessionIcons[todaySession.sessionType] || Heart; return <Icon className="w-4 h-4 text-primary" />; })()}
              <span className="text-xs text-text-muted">{todaySession.sessionType}</span>
              {todaySession.completed && <span className="text-xs text-primary font-medium ml-auto">Completed</span>}
            </div>
            <p className="text-base font-semibold">{todaySession.title}</p>
            <p className="text-text-secondary text-xs mt-1">{todaySession.description}</p>
            {!todaySession.isRestDay && (
              <div className="flex gap-3 mt-2 text-xs text-text-muted">
                {todaySession.durationMinutes && <span>{todaySession.durationMinutes} min</span>}
                {todaySession.distanceKm && <span>{todaySession.distanceKm} km</span>}
              </div>
            )}
            {!todaySession.completed && !todaySession.isRestDay && (
              <button onClick={() => router.push("/log")} className="mt-3 px-4 py-2 bg-primary text-background font-medium text-sm rounded-xl hover:bg-primary-hover animate-pulse-soft">
                Log This Run
              </button>
            )}
          </div>
        ) : trainingPlan ? (
          <div className="bg-background rounded-xl p-4">
            <p className="text-text-secondary text-sm">No session scheduled for today.</p>
            <button onClick={() => router.push("/training")} className="mt-3 px-4 py-2 bg-primary/10 text-primary font-medium text-sm rounded-xl hover:bg-primary/20">View Training Plan</button>
          </div>
        ) : (
          <div className="bg-background rounded-xl p-4">
            <p className="text-text-secondary text-sm">You haven&apos;t generated your training plan yet!</p>
            <button onClick={() => router.push("/training")} className="mt-3 px-4 py-2 bg-primary text-background font-medium text-sm rounded-xl hover:bg-primary-hover">Generate My Training Plan</button>
          </div>
        )}
      </div>

      {/* Weekly Overview */}
      {trainingPlan && (
        <div className="bg-surface rounded-2xl p-5 border border-border">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold font-[family-name:var(--font-space-grotesk)]">Week {currentWeek}</h2>
            <span className="text-xs text-text-muted">{weekCompleted.length} of {weekRunnable.length} done</span>
          </div>
          <div className="flex justify-between">
            {weekDays.map((d, i) => {
              const fullDay = fullWeekDays[i];
              const session = currentWeekSessions.find((s) => s.dayOfWeek === fullDay);
              const isToday = i === todayIdx;
              const isCompleted = session?.completed;
              const isRest = session?.isRestDay;
              return (
                <div key={d} className="flex flex-col items-center gap-1.5">
                  <span className={cn("text-[10px]", isToday ? "text-primary font-bold" : "text-text-muted")}>{d}</span>
                  <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium",
                    isCompleted ? "bg-primary text-background" :
                    isToday ? "border-2 border-primary text-primary animate-pulse-soft" :
                    isRest ? "bg-border/50 text-text-muted" :
                    "border border-border text-text-muted"
                  )}>
                    {isCompleted ? "\u2713" : ""}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 w-full h-1.5 bg-border rounded-full overflow-hidden">
            <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${weekRunnable.length > 0 ? (weekCompleted.length / weekRunnable.length) * 100 : 0}%` }} />
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-surface rounded-2xl p-4 border border-border">
          <div className="flex items-center gap-2 mb-2"><Flame className="w-4 h-4 text-secondary" /><span className="text-xs text-text-muted">Streak</span></div>
          <p className="text-2xl font-bold font-[family-name:var(--font-space-grotesk)]">{streak} <span className="text-sm font-normal text-text-muted">days</span></p>
        </div>
        <div className="bg-surface rounded-2xl p-4 border border-border">
          <div className="flex items-center gap-2 mb-2"><Target className="w-4 h-4 text-primary" /><span className="text-xs text-text-muted">Total Runs</span></div>
          <p className="text-2xl font-bold font-[family-name:var(--font-space-grotesk)]">{totalRuns}</p>
        </div>
        <div className="bg-surface rounded-2xl p-4 border border-border">
          <div className="flex items-center gap-2 mb-2"><TrendingUp className="w-4 h-4 text-info" /><span className="text-xs text-text-muted">Total Distance</span></div>
          <p className="text-2xl font-bold font-[family-name:var(--font-space-grotesk)]">{totalDistanceKm.toFixed(1)} <span className="text-sm font-normal text-text-muted">km</span></p>
        </div>
        <div className="bg-surface rounded-2xl p-4 border border-border">
          <div className="flex items-center gap-2 mb-2"><Calendar className="w-4 h-4 text-cross-train" /><span className="text-xs text-text-muted">Goal</span></div>
          <p className="text-sm font-semibold">{assessment.runningGoal}</p>
          {assessment.targetDate && <p className="text-xs text-text-muted mt-1">{daysUntil(assessment.targetDate)} days to go</p>}
        </div>
      </div>

      {/* Race Countdown */}
      {assessment.targetDate && daysUntil(assessment.targetDate) > 0 && (
        <button onClick={() => router.push("/race-day")} className="w-full bg-surface rounded-2xl p-5 border border-border flex items-center justify-between group hover:border-primary/30">
          <div className="text-left">
            <p className="text-sm text-text-muted">Upcoming Race</p>
            <p className="text-lg font-bold font-[family-name:var(--font-space-grotesk)]"><span className="text-primary">{daysUntil(assessment.targetDate)}</span> days until your {assessment.runningGoal}</p>
          </div>
          <ChevronRight className="w-5 h-5 text-text-muted group-hover:text-primary" />
        </button>
      )}

      {/* Quote */}
      <div className="bg-surface rounded-2xl p-5 border border-border">
        <p className="text-text-secondary text-sm italic">&ldquo;{dailyQuote.text}&rdquo;</p>
        <p className="text-text-muted text-xs mt-2">&mdash; {dailyQuote.author}</p>
      </div>
    </div>
  );
}
