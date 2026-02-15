"use client";

import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Footprints, Loader2, RefreshCw, Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface ShoeRec {
  name: string;
  category: string;
  whyRecommended: string;
  priceRange: string;
  bestFor: string;
}

interface GearItem {
  item: string;
  category: string;
  priority: string;
  description: string;
}

interface GearData {
  shoes: ShoeRec[];
  essentials: GearItem[];
}

export default function GearPage() {
  const { user } = useUser();
  const convexUser = useQuery(api.users.getByClerkId, user?.id ? { clerkId: user.id } : "skip");
  const assessment = useQuery(api.assessments.getByUserId, convexUser?._id ? { userId: convexUser._id } : "skip");
  const gearChecklist = useQuery(api.gearChecklist.getByUserId, convexUser?._id ? { userId: convexUser._id } : "skip") as { _id: string; itemName: string; checked: boolean; category: string; priority: string }[] | undefined;
  const createGearItem = useMutation(api.gearChecklist.create);
  const toggleGearItem = useMutation(api.gearChecklist.toggle);

  const [gearData, setGearData] = useState<GearData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (assessment && !gearData && !loading) fetchGear();
  }, [assessment]);

  const fetchGear = async () => {
    if (!assessment) return;
    setLoading(true);
    try {
      const resp = await fetch("/api/ai/gear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          footArchType: assessment.footArchType,
          pronation: assessment.pronation,
          runningSurface: assessment.runningSurface,
          hasRunningShoes: assessment.hasRunningShoes,
          weightKg: assessment.weightKg,
          gender: assessment.gender,
          runningGoal: assessment.runningGoal,
          trainingDaysPerWeek: assessment.trainingDaysPerWeek,
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        setGearData(data);
        // Create gear checklist items if they don't exist yet
        if (convexUser && (!gearChecklist || gearChecklist.length === 0)) {
          for (const item of data.essentials) {
            await createGearItem({
              userId: convexUser._id,
              itemName: item.item,
              category: item.category,
              priority: item.priority,
            });
          }
        }
      }
    } catch (e) { console.error("Gear fetch failed:", e); }
    finally { setLoading(false); }
  };

  if (!convexUser || assessment === undefined) {
    return <div className="flex items-center justify-center min-h-[60vh]"><Footprints className="w-10 h-10 text-primary animate-pulse" /></div>;
  }

  const categoryIcon: Record<string, string> = {
    "Best Overall": "🏆", "Budget Pick": "💰", "Premium Pick": "⭐",
    "Long Run": "🏃", "Speed Work": "⚡", "Daily trainer": "👟",
  };

  const priorityColors: Record<string, string> = {
    "Must Have": "text-primary bg-primary/10 border-primary/30",
    "Nice to Have": "text-info bg-info/10 border-info/30",
    "Later": "text-text-muted bg-border/50 border-border",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-[family-name:var(--font-space-grotesk)]">Gear</h1>
        <p className="text-text-secondary text-sm mt-1">Shoe and gear recommendations for your profile</p>
      </div>

      {/* Shoe Profile */}
      {assessment && (
        <div className="bg-surface rounded-2xl p-5 border border-border">
          <h2 className="text-lg font-semibold font-[family-name:var(--font-space-grotesk)] mb-3">Your Shoe Profile</h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Foot Arch", value: assessment.footArchType },
              { label: "Pronation", value: assessment.pronation },
              { label: "Surface", value: assessment.runningSurface },
              { label: "Current Shoes", value: assessment.hasRunningShoes },
            ].map(({ label, value }) => (
              <div key={label} className="bg-background rounded-xl p-3">
                <p className="text-xs text-text-muted">{label}</p>
                <p className="text-sm font-medium mt-0.5">{value}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading && (
        <div className="bg-surface rounded-2xl p-8 border border-border text-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-3" />
          <p className="text-text-secondary text-sm">Generating shoe recommendations...</p>
        </div>
      )}

      {/* Shoe Recommendations */}
      {gearData && (
        <>
          <div>
            <h2 className="text-lg font-semibold font-[family-name:var(--font-space-grotesk)] mb-3">Recommended Shoes</h2>
            <div className="space-y-3">
              {gearData.shoes.map((shoe, i) => (
                <div key={i} className="bg-surface rounded-2xl p-4 border border-border">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span>{categoryIcon[shoe.category] || "👟"}</span>
                        <span className="text-xs text-text-muted">{shoe.category}</span>
                      </div>
                      <p className="text-sm font-semibold">{shoe.name}</p>
                    </div>
                    <span className="text-xs text-primary font-medium bg-primary/10 px-2 py-1 rounded-lg">{shoe.priceRange}</span>
                  </div>
                  <p className="text-xs text-text-secondary mt-1">{shoe.whyRecommended}</p>
                  <p className="text-xs text-text-muted mt-2">Best for: {shoe.bestFor}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Gear Essentials Checklist */}
          <div>
            <h2 className="text-lg font-semibold font-[family-name:var(--font-space-grotesk)] mb-3">Gear Essentials</h2>
            {["Must Have", "Nice to Have", "Later"].map((priority) => {
              const items = (gearChecklist || []).filter((g) => g.priority === priority);
              if (items.length === 0) {
                const fallback = gearData.essentials.filter((e) => e.priority === priority);
                if (fallback.length === 0) return null;
                return (
                  <div key={priority} className="mb-4">
                    <p className={cn("text-xs font-medium px-2 py-1 rounded-lg border inline-block mb-2", priorityColors[priority] || "")}>{priority}</p>
                    <div className="space-y-2">
                      {fallback.map((item, i) => (
                        <div key={i} className="bg-surface rounded-xl p-3 border border-border flex items-start gap-3">
                          <div className="w-5 h-5 rounded border border-border shrink-0 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium">{item.item}</p>
                            <p className="text-xs text-text-muted">{item.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }
              return (
                <div key={priority} className="mb-4">
                  <p className={cn("text-xs font-medium px-2 py-1 rounded-lg border inline-block mb-2", priorityColors[priority] || "")}>{priority}</p>
                  <div className="space-y-2">
                    {items.map((item) => (
                      <button key={item._id} onClick={() => toggleGearItem({ itemId: item._id as any })} className="w-full bg-surface rounded-xl p-3 border border-border flex items-start gap-3 text-left hover:bg-surface-hover">
                        <div className={cn("w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 mt-0.5", item.checked ? "bg-primary border-primary" : "border-border")}>
                          {item.checked && <Check className="w-3 h-3 text-background" />}
                        </div>
                        <p className={cn("text-sm font-medium", item.checked && "line-through text-text-muted")}>{item.itemName}</p>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <button onClick={fetchGear} disabled={loading} className="flex items-center gap-2 text-sm text-text-muted hover:text-primary mx-auto">
            <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
            Refresh recommendations
          </button>
        </>
      )}
    </div>
  );
}
