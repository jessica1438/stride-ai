"use client";

import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Footprints, Flag, Calendar, Loader2, Check, ChevronDown, ChevronRight, Trophy, Heart } from "lucide-react";
import { cn, daysUntil } from "@/lib/utils";

interface RaceDayData {
  pacingStrategy: {
    targetFinishTime: string;
    splits: string[];
    strategyNotes: string;
  };
  checklist: {
    weekBefore: string[];
    nightBefore: string[];
    raceMorning: string[];
  };
  whatToExpect: { question: string; answer: string }[];
  postRaceRecovery: {
    immediately: string;
    firstHour: string;
    firstWeek: string;
    celebration: string;
  };
}

interface ChecklistItem {
  _id: string;
  itemName: string;
  category: string;
  checked: boolean;
}

export default function RaceDayPage() {
  const { user } = useUser();
  const convexUser = useQuery(api.users.getByClerkId, user?.id ? { clerkId: user.id } : "skip");
  const assessment = useQuery(api.assessments.getByUserId, convexUser?._id ? { userId: convexUser._id } : "skip");
  const runLogs = useQuery(api.runLogs.getRecentByUserId, convexUser?._id ? { userId: convexUser._id, limit: 10 } : "skip") as { distanceKm: number; durationSeconds: number }[] | undefined;
  const raceDayChecklist = useQuery(api.raceDayChecklist.getByUserId, convexUser?._id ? { userId: convexUser._id } : "skip") as ChecklistItem[] | undefined;
  const createChecklistItem = useMutation(api.raceDayChecklist.create);
  const toggleChecklistItem = useMutation(api.raceDayChecklist.toggle);

  const [raceDayData, setRaceDayData] = useState<RaceDayData | null>(null);
  const [loading, setLoading] = useState(false);
  const [expandedSection, setExpandedSection] = useState<string | null>("pacing");
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const targetDate = assessment?.targetDate;
  const daysLeft = targetDate ? daysUntil(targetDate) : null;

  useEffect(() => {
    if (assessment && !raceDayData && !loading) fetchRaceDayContent();
  }, [assessment]);

  const fetchRaceDayContent = async () => {
    if (!assessment) return;
    setLoading(true);
    try {
      const avgPace = runLogs && runLogs.length > 0
        ? runLogs.reduce((sum, l) => sum + l.durationSeconds / l.distanceKm, 0) / runLogs.length
        : null;
      const avgPaceStr = avgPace ? `${Math.floor(avgPace / 60)}:${Math.round(avgPace % 60).toString().padStart(2, "0")}/km` : null;

      const resp = await fetch("/api/ai/race-day", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          runningGoal: assessment.runningGoal,
          estimatedPace: assessment.estimatedPace,
          targetDate: assessment.targetDate,
          runnerLevel: assessment.runnerLevel,
          recentRunsCount: runLogs?.length || 0,
          averagePace: avgPaceStr,
        }),
      });

      if (resp.ok) {
        const data = await resp.json();
        setRaceDayData(data);
        // Populate checklist if empty
        if (convexUser && (!raceDayChecklist || raceDayChecklist.length === 0)) {
          for (const item of data.checklist.weekBefore) await createChecklistItem({ userId: convexUser._id, itemName: item, category: "weekBefore" });
          for (const item of data.checklist.nightBefore) await createChecklistItem({ userId: convexUser._id, itemName: item, category: "nightBefore" });
          for (const item of data.checklist.raceMorning) await createChecklistItem({ userId: convexUser._id, itemName: item, category: "raceMorning" });
        }
      }
    } catch (e) { console.error("Race day fetch failed:", e); }
    finally { setLoading(false); }
  };

  if (!convexUser || assessment === undefined) {
    return <div className="flex items-center justify-center min-h-[60vh]"><Footprints className="w-10 h-10 text-primary animate-pulse" /></div>;
  }

  const toggle = (s: string) => setExpandedSection(expandedSection === s ? null : s);

  const renderChecklist = (category: string, title: string) => {
    const items = (raceDayChecklist || []).filter((i) => i.category === category);
    if (items.length === 0) return null;
    const checkedCount = items.filter((i) => i.checked).length;
    return (
      <div className="bg-surface rounded-2xl border border-border overflow-hidden">
        <button onClick={() => toggle(category)} className="w-full flex items-center justify-between p-4 hover:bg-surface-hover">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">{title}</span>
            <span className="text-xs text-text-muted">{checkedCount}/{items.length}</span>
          </div>
          {expandedSection === category ? <ChevronDown className="w-4 h-4 text-text-muted" /> : <ChevronRight className="w-4 h-4 text-text-muted" />}
        </button>
        {expandedSection === category && (
          <div className="px-4 pb-4 space-y-2">
            {items.map((item) => (
              <button key={item._id} onClick={() => toggleChecklistItem({ itemId: item._id as any })} className="w-full flex items-start gap-3 p-2 rounded-lg hover:bg-background text-left">
                <div className={cn("w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 mt-0.5", item.checked ? "bg-primary border-primary" : "border-border")}>
                  {item.checked && <Check className="w-3 h-3 text-background" />}
                </div>
                <span className={cn("text-sm", item.checked && "line-through text-text-muted")}>{item.itemName}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-[family-name:var(--font-space-grotesk)]">Race Day</h1>
        <p className="text-text-secondary text-sm mt-1">Prepare for your big day</p>
      </div>

      {/* Countdown */}
      {targetDate && daysLeft !== null && daysLeft > 0 ? (
        <div className="bg-surface rounded-2xl p-6 border border-border text-center">
          <Flag className="w-10 h-10 text-secondary mx-auto mb-3" />
          <p className="text-4xl font-bold font-[family-name:var(--font-space-grotesk)] text-primary">{daysLeft}</p>
          <p className="text-text-secondary text-sm mt-1">days until your {assessment?.runningGoal}</p>
          <p className="text-text-muted text-xs mt-2">{new Date(targetDate).toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
        </div>
      ) : (
        <div className="bg-surface rounded-2xl p-6 border border-border text-center">
          <Calendar className="w-10 h-10 text-text-muted mx-auto mb-3" />
          <h2 className="text-lg font-semibold font-[family-name:var(--font-space-grotesk)] mb-2">No Race Date Set</h2>
          <p className="text-text-secondary text-sm">Set a target date in your profile to get personalized race day prep.</p>
        </div>
      )}

      {loading && (
        <div className="bg-surface rounded-2xl p-8 border border-border text-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-3" />
          <p className="text-text-secondary text-sm">Generating race day content...</p>
        </div>
      )}

      {raceDayData && (
        <>
          {/* Pacing Strategy */}
          <div className="bg-surface rounded-2xl border border-border overflow-hidden">
            <button onClick={() => toggle("pacing")} className="w-full flex items-center justify-between p-4 hover:bg-surface-hover">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-secondary" />
                <span className="text-sm font-medium">Pacing Strategy</span>
              </div>
              {expandedSection === "pacing" ? <ChevronDown className="w-4 h-4 text-text-muted" /> : <ChevronRight className="w-4 h-4 text-text-muted" />}
            </button>
            {expandedSection === "pacing" && (
              <div className="px-4 pb-4 space-y-3">
                <div className="bg-primary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-text-muted">Target Finish Time</p>
                  <p className="text-lg font-bold text-primary">{raceDayData.pacingStrategy.targetFinishTime}</p>
                </div>
                <p className="text-sm text-text-secondary">{raceDayData.pacingStrategy.strategyNotes}</p>
                <div className="space-y-2">
                  {raceDayData.pacingStrategy.splits.map((split, i) => (
                    <div key={i} className="bg-background rounded-lg p-3 text-xs text-text-secondary">{split}</div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Checklists */}
          {renderChecklist("weekBefore", "Week Before")}
          {renderChecklist("nightBefore", "Night Before")}
          {renderChecklist("raceMorning", "Race Morning")}

          {/* What to Expect */}
          <div className="bg-surface rounded-2xl border border-border overflow-hidden">
            <button onClick={() => toggle("expect")} className="w-full flex items-center justify-between p-4 hover:bg-surface-hover">
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium">What to Expect at Your First Race</span>
              </div>
              {expandedSection === "expect" ? <ChevronDown className="w-4 h-4 text-text-muted" /> : <ChevronRight className="w-4 h-4 text-text-muted" />}
            </button>
            {expandedSection === "expect" && (
              <div className="px-4 pb-4 space-y-2">
                {raceDayData.whatToExpect.map((faq, i) => (
                  <button key={i} onClick={() => setExpandedFaq(expandedFaq === i ? null : i)} className="w-full text-left bg-background rounded-xl p-3 hover:bg-surface-hover">
                    <p className="text-sm font-medium">{faq.question}</p>
                    {expandedFaq === i && <p className="text-xs text-text-secondary mt-2">{faq.answer}</p>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Post-Race Recovery */}
          <div className="bg-surface rounded-2xl border border-border overflow-hidden">
            <button onClick={() => toggle("recovery")} className="w-full flex items-center justify-between p-4 hover:bg-surface-hover">
              <span className="text-sm font-medium">Post-Race Recovery</span>
              {expandedSection === "recovery" ? <ChevronDown className="w-4 h-4 text-text-muted" /> : <ChevronRight className="w-4 h-4 text-text-muted" />}
            </button>
            {expandedSection === "recovery" && (
              <div className="px-4 pb-4 space-y-3">
                {[
                  { title: "Right After Finishing", text: raceDayData.postRaceRecovery.immediately },
                  { title: "First Hour", text: raceDayData.postRaceRecovery.firstHour },
                  { title: "First Week Back", text: raceDayData.postRaceRecovery.firstWeek },
                  { title: "Celebrate!", text: raceDayData.postRaceRecovery.celebration },
                ].map(({ title, text }) => (
                  <div key={title} className="bg-background rounded-xl p-3">
                    <p className="text-xs text-primary font-medium mb-1">{title}</p>
                    <p className="text-sm text-text-secondary">{text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
