"use client";

import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Droplets, Footprints, Loader2, RefreshCw, Minus, Plus, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface NutritionData {
  phaseSummary: string;
  dailyWaterTarget: number;
  preRun: string[];
  postRun: string[];
  trainingDayMeals: string[];
  phaseTips: string[];
  raceWeekPlan: string[] | null;
}

export default function NutritionPage() {
  const { user } = useUser();
  const convexUser = useQuery(api.users.getByClerkId, user?.id ? { clerkId: user.id } : "skip");
  const assessment = useQuery(api.assessments.getByUserId, convexUser?._id ? { userId: convexUser._id } : "skip");
  const trainingPlan = useQuery(api.trainingPlans.getActiveByUserId, convexUser?._id ? { userId: convexUser._id } : "skip");

  const today = new Date().toISOString().split("T")[0];
  const hydrationLog = useQuery(api.hydrationLogs.getByUserAndDate, convexUser?._id ? { userId: convexUser._id, date: today } : "skip");
  const upsertHydration = useMutation(api.hydrationLogs.upsert);

  const [nutritionData, setNutritionData] = useState<NutritionData | null>(null);
  const [loading, setLoading] = useState(false);
  const [expandedSection, setExpandedSection] = useState<string | null>("preRun");

  const waterTarget = nutritionData?.dailyWaterTarget || 8;
  const currentGlasses = hydrationLog?.glasses || 0;

  useEffect(() => {
    if (assessment && !nutritionData && !loading) {
      fetchNutrition();
    }
  }, [assessment]);

  const fetchNutrition = async () => {
    if (!assessment) return;
    setLoading(true);
    try {
      const isRaceWeek = assessment.targetDate
        ? (new Date(assessment.targetDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24) <= 7
        : false;

      const resp = await fetch("/api/ai/nutrition", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weightKg: assessment.weightKg,
          runningGoal: assessment.runningGoal,
          trainingPhase: trainingPlan ? `Week ${trainingPlan.currentWeek} of ${trainingPlan.totalWeeks}` : "Pre-training",
          currentWeek: trainingPlan?.currentWeek || 1,
          totalWeeks: trainingPlan?.totalWeeks || 12,
          trainingDaysPerWeek: assessment.trainingDaysPerWeek,
          targetDate: assessment.targetDate,
          isRaceWeek,
        }),
      });
      if (resp.ok) setNutritionData(await resp.json());
    } catch (e) { console.error("Nutrition fetch failed:", e); }
    finally { setLoading(false); }
  };

  const updateWater = async (delta: number) => {
    if (!convexUser) return;
    const newGlasses = Math.max(0, currentGlasses + delta);
    await upsertHydration({ userId: convexUser._id, date: today, glasses: newGlasses, targetGlasses: waterTarget });
  };

  if (!convexUser) {
    return <div className="flex items-center justify-center min-h-[60vh]"><Footprints className="w-10 h-10 text-primary animate-pulse" /></div>;
  }

  const toggle = (section: string) => setExpandedSection(expandedSection === section ? null : section);
  const waterPercent = Math.min((currentGlasses / waterTarget) * 100, 100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-[family-name:var(--font-space-grotesk)]">Nutrition</h1>
        <p className="text-text-secondary text-sm mt-1">Fuel your runs with the right nutrition</p>
      </div>

      {/* Phase Summary */}
      {nutritionData && (
        <div className="bg-surface rounded-2xl p-4 border border-border">
          <p className="text-text-secondary text-sm">{nutritionData.phaseSummary}</p>
        </div>
      )}

      {/* Hydration Tracker */}
      <div className="bg-surface rounded-2xl p-5 border border-border">
        <div className="flex items-center gap-2 mb-4">
          <Droplets className="w-5 h-5 text-info" />
          <h2 className="text-lg font-semibold font-[family-name:var(--font-space-grotesk)]">Daily Hydration</h2>
        </div>
        <div className="flex items-center justify-between mb-3">
          <div className="text-center">
            <p className="text-3xl font-bold font-[family-name:var(--font-space-grotesk)] text-info">{currentGlasses}</p>
            <p className="text-xs text-text-muted">of {waterTarget} glasses</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => updateWater(-1)} className="w-10 h-10 rounded-full bg-background border border-border flex items-center justify-center hover:border-info">
              <Minus className="w-4 h-4 text-text-muted" />
            </button>
            <button onClick={() => updateWater(1)} className="w-10 h-10 rounded-full bg-info/10 border border-info/30 flex items-center justify-center hover:bg-info/20">
              <Plus className="w-4 h-4 text-info" />
            </button>
          </div>
        </div>
        {/* Water fill bar */}
        <div className="w-full h-4 bg-border rounded-full overflow-hidden">
          <div className="h-full bg-info rounded-full transition-all duration-300" style={{ width: `${waterPercent}%` }} />
        </div>
        {waterPercent >= 100 && <p className="text-info text-xs mt-2 text-center font-medium">Great job staying hydrated!</p>}
      </div>

      {/* Loading */}
      {loading && (
        <div className="bg-surface rounded-2xl p-8 border border-border text-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-3" />
          <p className="text-text-secondary text-sm">Generating meal suggestions...</p>
        </div>
      )}

      {/* Meal Suggestions */}
      {nutritionData && (
        <div className="space-y-3">
          {[
            { key: "preRun", title: "Pre-Run Meals", icon: "🏃", items: nutritionData.preRun },
            { key: "postRun", title: "Post-Run Recovery", icon: "💪", items: nutritionData.postRun },
            { key: "trainingDay", title: "Training Day Meals", icon: "🍽️", items: nutritionData.trainingDayMeals },
          ].map(({ key, title, icon, items }) => (
            <div key={key} className="bg-surface rounded-2xl border border-border overflow-hidden">
              <button onClick={() => toggle(key)} className="w-full flex items-center justify-between p-4 hover:bg-surface-hover">
                <div className="flex items-center gap-2">
                  <span>{icon}</span>
                  <span className="text-sm font-medium">{title}</span>
                </div>
                {expandedSection === key ? <ChevronDown className="w-4 h-4 text-text-muted" /> : <ChevronRight className="w-4 h-4 text-text-muted" />}
              </button>
              {expandedSection === key && (
                <div className="px-4 pb-4 space-y-2">
                  {items.map((item, i) => (
                    <div key={i} className="bg-background rounded-xl p-3 text-sm text-text-secondary">{item}</div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {/* Phase Tips */}
          <div className="bg-surface rounded-2xl border border-border overflow-hidden">
            <button onClick={() => toggle("tips")} className="w-full flex items-center justify-between p-4 hover:bg-surface-hover">
              <div className="flex items-center gap-2">
                <span>💡</span>
                <span className="text-sm font-medium">Phase-Specific Tips</span>
              </div>
              {expandedSection === "tips" ? <ChevronDown className="w-4 h-4 text-text-muted" /> : <ChevronRight className="w-4 h-4 text-text-muted" />}
            </button>
            {expandedSection === "tips" && (
              <div className="px-4 pb-4 space-y-2">
                {nutritionData.phaseTips.map((tip, i) => (
                  <div key={i} className="bg-background rounded-xl p-3 text-sm text-text-secondary">{tip}</div>
                ))}
              </div>
            )}
          </div>

          {/* Race Week Plan */}
          {nutritionData.raceWeekPlan && (
            <div className="bg-secondary/10 rounded-2xl border border-secondary/30 p-5">
              <h3 className="text-sm font-semibold text-secondary mb-3">Race Week Nutrition Plan</h3>
              <div className="space-y-2">
                {nutritionData.raceWeekPlan.map((day, i) => (
                  <div key={i} className="bg-background rounded-xl p-3 text-sm text-text-secondary">
                    <span className="text-secondary font-medium">Day {i + 1}: </span>{day}
                  </div>
                ))}
              </div>
            </div>
          )}

          <button onClick={fetchNutrition} disabled={loading} className="flex items-center gap-2 text-sm text-text-muted hover:text-primary mx-auto">
            <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
            Refresh suggestions
          </button>
        </div>
      )}

      <div className="text-xs text-text-muted bg-surface rounded-xl p-3 border border-border">
        This guidance is AI-generated and general in nature. For specific dietary needs or medical conditions, please consult a registered dietitian.
      </div>
    </div>
  );
}
