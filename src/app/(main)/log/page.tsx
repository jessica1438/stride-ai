"use client";

import { useState } from "react";
import { useUser } from "@clerk/nextjs";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Footprints, Plus, Clock, MapPin, Loader2 } from "lucide-react";
import { formatDuration, formatDistance } from "@/lib/utils";

const feelEmojis = [
  { value: 1, emoji: "\u{1F62B}", label: "Struggled" },
  { value: 2, emoji: "\u{1F613}", label: "Tough" },
  { value: 3, emoji: "\u{1F60A}", label: "Good" },
  { value: 4, emoji: "\u{1F604}", label: "Great" },
  { value: 5, emoji: "\u{1F929}", label: "Amazing" },
];

interface Session {
  _id: string;
  week: number;
  day: number;
  dayOfWeek: string;
  sessionType: string;
  title: string;
  durationMinutes?: number;
  distanceKm?: number;
  targetPaceMin?: string;
  targetPaceMax?: string;
  isRestDay: boolean;
  completed: boolean;
}

interface RunLog {
  _id: string;
  date: string;
  distanceKm: number;
  durationSeconds: number;
  feelRating?: number;
  aiFeedback?: string;
}

export default function LogRunPage() {
  const { user } = useUser();
  const convexUser = useQuery(api.users.getByClerkId, user?.id ? { clerkId: user.id } : "skip");
  const runLogs = useQuery(api.runLogs.getByUserId, convexUser?._id ? { userId: convexUser._id } : "skip") as RunLog[] | undefined;
  const trainingPlan = useQuery(api.trainingPlans.getActiveByUserId, convexUser?._id ? { userId: convexUser._id } : "skip");
  const sessions = useQuery(api.trainingSessions.getByPlanId, trainingPlan?._id ? { planId: trainingPlan._id } : "skip") as Session[] | undefined;

  const createRunLog = useMutation(api.runLogs.create);
  const updateAIFeedback = useMutation(api.runLogs.updateAIFeedback);

  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [distance, setDistance] = useState("");
  const [hours, setHours] = useState("");
  const [minutes, setMinutes] = useState("");
  const [seconds, setSeconds] = useState("");
  const [feel, setFeel] = useState<number | null>(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  if (!convexUser || runLogs === undefined) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Footprints className="w-10 h-10 text-primary animate-pulse" />
      </div>
    );
  }

  // Find today's planned session for auto-linking
  const todayStr = new Date().toISOString().split("T")[0];
  const dayOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][new Date().getDay()];
  const todaySession = sessions?.find(
    (s) => s.dayOfWeek === dayOfWeek && s.week === (trainingPlan?.currentWeek || 1) && !s.completed && !s.isRestDay
  );
  const linkedSession = date === todayStr ? todaySession : null;

  const handleSave = async () => {
    if (!distance || (!hours && !minutes && !seconds)) return;
    setSaving(true);
    const totalSeconds = (parseInt(hours) || 0) * 3600 + (parseInt(minutes) || 0) * 60 + (parseInt(seconds) || 0);

    try {
      const runLogId = await createRunLog({
        userId: convexUser._id,
        sessionId: linkedSession?._id as any || undefined,
        date,
        distanceKm: parseFloat(distance),
        durationSeconds: totalSeconds,
        feelRating: feel || undefined,
        notes: notes || undefined,
      });

      // Get AI feedback in background
      const paceSeconds = totalSeconds / parseFloat(distance);
      const paceMin = Math.floor(paceSeconds / 60);
      const paceSec = Math.round(paceSeconds % 60);
      try {
        const resp = await fetch("/api/ai/run-feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            distanceKm: parseFloat(distance),
            durationSeconds: totalSeconds,
            pacePerKm: `${paceMin}:${paceSec.toString().padStart(2, "0")}`,
            feelRating: feel,
            notes,
            plannedSession: linkedSession ? {
              sessionType: linkedSession.sessionType,
              title: linkedSession.title,
              durationMinutes: linkedSession.durationMinutes,
              distanceKm: linkedSession.distanceKm,
              targetPaceMin: linkedSession.targetPaceMin,
              targetPaceMax: linkedSession.targetPaceMax,
            } : null,
          }),
        });
        if (resp.ok) {
          const { feedback } = await resp.json();
          await updateAIFeedback({ runLogId: runLogId as any, aiFeedback: feedback });
        }
      } catch { /* AI feedback non-critical */ }

      setDistance(""); setHours(""); setMinutes(""); setSeconds(""); setFeel(null); setNotes("");
    } catch (error) {
      console.error("Failed to save run:", error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-[family-name:var(--font-space-grotesk)]">Log Run</h1>
        <p className="text-text-secondary text-sm mt-1">Record your run and get AI feedback</p>
      </div>

      {linkedSession && (
        <div className="bg-primary/10 border border-primary/30 rounded-xl p-3">
          <p className="text-primary text-xs font-medium">Completing planned session</p>
          <p className="text-text-primary text-sm font-medium">
            {linkedSession.title} — Week {linkedSession.week}, Day {linkedSession.day}
          </p>
        </div>
      )}

      <div className="bg-surface rounded-2xl p-5 border border-border space-y-4">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-4 py-3 bg-background border border-border rounded-xl text-text-primary focus:outline-none focus:border-primary text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Distance (km)</label>
          <input type="number" value={distance} onChange={(e) => setDistance(e.target.value)} placeholder="5.0" step="0.1" className="w-full px-4 py-3 bg-background border border-border rounded-xl text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Duration</label>
          <div className="flex gap-2">
            <input type="number" value={hours} onChange={(e) => setHours(e.target.value)} placeholder="0" min="0" className="flex-1 px-4 py-3 bg-background border border-border rounded-xl text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary text-sm text-center" />
            <span className="flex items-center text-text-muted text-xs">h</span>
            <input type="number" value={minutes} onChange={(e) => setMinutes(e.target.value)} placeholder="30" min="0" max="59" className="flex-1 px-4 py-3 bg-background border border-border rounded-xl text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary text-sm text-center" />
            <span className="flex items-center text-text-muted text-xs">m</span>
            <input type="number" value={seconds} onChange={(e) => setSeconds(e.target.value)} placeholder="00" min="0" max="59" className="flex-1 px-4 py-3 bg-background border border-border rounded-xl text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary text-sm text-center" />
            <span className="flex items-center text-text-muted text-xs">s</span>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-3">How did it feel?</label>
          <div className="flex justify-between">
            {feelEmojis.map((f) => (
              <button key={f.value} type="button" onClick={() => setFeel(f.value)} className={`flex flex-col items-center gap-1 p-2 rounded-xl ${feel === f.value ? "bg-primary/10 border border-primary" : "border border-transparent"}`}>
                <span className="text-2xl">{f.emoji}</span>
                <span className="text-[10px] text-text-muted">{f.label}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Notes (optional)</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="How you felt, weather, pain, etc." rows={2} className="w-full px-4 py-3 bg-background border border-border rounded-xl text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary text-sm resize-none" />
        </div>
        <button onClick={handleSave} disabled={saving || !distance} className="w-full py-3 bg-primary text-background font-semibold text-sm rounded-xl hover:bg-primary-hover disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2">
          {saving ? (<><Loader2 className="w-4 h-4 animate-spin" />Saving &amp; getting feedback...</>) : "Save Run"}
        </button>
      </div>

      <div>
        <h2 className="text-lg font-semibold font-[family-name:var(--font-space-grotesk)] mb-3">Run History</h2>
        {runLogs.length === 0 ? (
          <div className="bg-surface rounded-2xl p-8 border border-border text-center">
            <Plus className="w-10 h-10 text-text-muted mx-auto mb-3" />
            <p className="text-text-secondary text-sm">No runs logged yet. Complete your first run and log it above!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {runLogs.map((log: RunLog) => {
              const paceSeconds = log.durationSeconds / log.distanceKm;
              return (
                <div key={log._id} className="bg-surface rounded-xl p-4 border border-border">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">{log.date}</span>
                    {log.feelRating && <span className="text-lg">{feelEmojis.find((f) => f.value === log.feelRating)?.emoji}</span>}
                  </div>
                  <div className="flex gap-4 text-sm text-text-secondary">
                    <div className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{formatDistance(log.distanceKm)}</div>
                    <div className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{formatDuration(log.durationSeconds)}</div>
                    <div>Pace: {formatDuration(Math.round(paceSeconds))}/km</div>
                  </div>
                  {log.aiFeedback && (
                    <div className="mt-2 text-xs text-text-secondary bg-background rounded-lg p-3 border border-border">
                      <p className="text-primary text-[10px] font-medium mb-1">AI Coach Feedback</p>
                      {log.aiFeedback}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
