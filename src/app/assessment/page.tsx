"use client";

import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useRouter } from "next/navigation";
import { ProgressBar } from "@/components/assessment/progress-bar";
import { SelectCard } from "@/components/assessment/select-card";
import { ChipSelect } from "@/components/assessment/chip-select";
import { Footprints, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { Id } from "../../../convex/_generated/dataModel";

interface AssessmentData {
  name: string;
  age: string;
  gender: string;
  heightCm: string;
  heightFeet: string;
  heightInches: string;
  weightKg: string;
  weightLbs: string;
  heightUnit: "cm" | "ft";
  weightUnit: "kg" | "lbs";
  activityLevel: string;
  runningExperience: string;
  longestDistance: string;
  otherExercises: string[];
  injuries: string;
  medicalRestrictions: boolean;
  medicalDetails: string;
  runningSurface: string;
  runningGoal: string;
  targetDate: string;
  trainingDaysPerWeek: string;
  preferredTime: string;
  hasRunningShoes: string;
  footArchType: string;
  pronation: string;
}

const initialData: AssessmentData = {
  name: "",
  age: "",
  gender: "",
  heightCm: "",
  heightFeet: "",
  heightInches: "",
  weightKg: "",
  weightLbs: "",
  heightUnit: "cm",
  weightUnit: "kg",
  activityLevel: "",
  runningExperience: "",
  longestDistance: "",
  otherExercises: [],
  injuries: "",
  medicalRestrictions: false,
  medicalDetails: "",
  runningSurface: "",
  runningGoal: "",
  targetDate: "",
  trainingDaysPerWeek: "",
  preferredTime: "",
  hasRunningShoes: "",
  footArchType: "",
  pronation: "",
};

export default function AssessmentPage() {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [data, setData] = useState<AssessmentData>(initialData);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiResults, setAiResults] = useState<{
    runnerLevel: string;
    runnerLevelExplanation: string;
    estimatedPace: string;
    assessmentSummary: string;
    recommendedPlanWeeks: number;
    gearRecommendations: string;
  } | null>(null);
  const [showResults, setShowResults] = useState(false);

  const convexUser = useQuery(
    api.users.getByClerkId,
    user?.id ? { clerkId: user.id } : "skip"
  );

  const createAssessment = useMutation(api.assessments.create);
  const updateWithAIResults = useMutation(api.assessments.updateWithAIResults);

  const totalSteps = 5;

  useEffect(() => {
    if (isLoaded && user) {
      setData((prev) => ({
        ...prev,
        name: user.fullName || user.firstName || "",
      }));
    }
  }, [isLoaded, user]);

  const update = (fields: Partial<AssessmentData>) => {
    setData((prev) => ({ ...prev, ...fields }));
  };

  const getHeightCm = (): number => {
    if (data.heightUnit === "cm") return parseFloat(data.heightCm) || 0;
    const feet = parseFloat(data.heightFeet) || 0;
    const inches = parseFloat(data.heightInches) || 0;
    return (feet * 12 + inches) * 2.54;
  };

  const getWeightKg = (): number => {
    if (data.weightUnit === "kg") return parseFloat(data.weightKg) || 0;
    return (parseFloat(data.weightLbs) || 0) / 2.20462;
  };

  const canProceed = (): boolean => {
    switch (step) {
      case 1:
        return (
          data.name.trim() !== "" &&
          data.age !== "" &&
          data.gender !== "" &&
          (data.heightUnit === "cm"
            ? data.heightCm !== ""
            : data.heightFeet !== "") &&
          (data.weightUnit === "kg" ? data.weightKg !== "" : data.weightLbs !== "")
        );
      case 2:
        return data.activityLevel !== "" && data.runningExperience !== "";
      case 3:
        return data.runningSurface !== "";
      case 4:
        return (
          data.runningGoal !== "" &&
          data.trainingDaysPerWeek !== "" &&
          data.preferredTime !== ""
        );
      case 5:
        return (
          data.hasRunningShoes !== "" &&
          data.footArchType !== "" &&
          data.pronation !== ""
        );
      default:
        return false;
    }
  };

  const handleSubmit = async () => {
    if (!convexUser) return;

    setIsAnalyzing(true);

    try {
      const assessmentId = await createAssessment({
        userId: convexUser._id,
        name: data.name,
        age: parseInt(data.age),
        gender: data.gender,
        heightCm: getHeightCm(),
        weightKg: getWeightKg(),
        activityLevel: data.activityLevel,
        runningExperience: data.runningExperience,
        longestDistance: data.longestDistance || undefined,
        otherExercises: data.otherExercises,
        injuries: data.injuries || undefined,
        medicalRestrictions: data.medicalRestrictions,
        medicalDetails: data.medicalDetails || undefined,
        runningSurface: data.runningSurface,
        runningGoal: data.runningGoal,
        targetDate: data.targetDate || undefined,
        trainingDaysPerWeek: parseInt(data.trainingDaysPerWeek),
        preferredTime: data.preferredTime,
        hasRunningShoes: data.hasRunningShoes,
        footArchType: data.footArchType,
        pronation: data.pronation,
      });

      // Call AI analysis endpoint
      const response = await fetch("/api/ai/assess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          heightCm: getHeightCm(),
          weightKg: getWeightKg(),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`AI analysis failed: ${errorData.details || response.statusText}`);
      }

      const results = await response.json();
      setAiResults(results);

      // Save AI results to Convex
      await updateWithAIResults({
        assessmentId: assessmentId as Id<"assessments">,
        runnerLevel: results.runnerLevel,
        runnerLevelExplanation: results.runnerLevelExplanation,
        estimatedPace: results.estimatedPace,
        assessmentSummary: results.assessmentSummary,
        recommendedPlanWeeks: results.recommendedPlanWeeks,
        gearRecommendations: results.gearRecommendations,
      });

      setShowResults(true);
    } catch (error) {
      console.error("Assessment error:", error);
      // Still show results page with fallback
      setAiResults({
        runnerLevel: "Beginner Level 1",
        runnerLevelExplanation:
          "Based on your profile, you're starting from scratch — and that's perfectly fine!",
        estimatedPace: "8:00-9:00 min/km (12:50-14:30 min/mile)",
        assessmentSummary:
          "Welcome to your running journey! We'll build your plan based on your profile and help you reach your goal step by step.",
        recommendedPlanWeeks: 12,
        gearRecommendations:
          "Start with a good pair of running shoes suited to your foot type. We'll give you detailed recommendations in the Gear section.",
      });
      setShowResults(true);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Loading state
  if (!isLoaded || convexUser === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Footprints className="w-10 h-10 text-primary animate-pulse" />
      </div>
    );
  }

  // AI Analyzing screen
  if (isAnalyzing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-6 px-4">
          <div className="relative">
            <Footprints className="w-16 h-16 text-primary mx-auto animate-pulse-soft" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold font-[family-name:var(--font-space-grotesk)]">
              Analyzing your profile...
            </h2>
            <p className="text-text-secondary text-sm max-w-sm mx-auto">
              Our AI coach is reviewing your answers and building your
              personalized assessment. This will just be a moment.
            </p>
          </div>
          <Loader2 className="w-6 h-6 text-primary animate-spin mx-auto" />
        </div>
      </div>
    );
  }

  // Results screen
  if (showResults && aiResults) {
    return (
      <div className="min-h-screen bg-background py-8 px-4">
        <div className="max-w-lg mx-auto space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold font-[family-name:var(--font-space-grotesk)]">
              Your Assessment Results
            </h1>
            <p className="text-text-secondary text-sm">
              Here&apos;s what our AI coach thinks
            </p>
          </div>

          {/* Runner Level Badge */}
          <div className="bg-surface rounded-2xl p-6 border border-border text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary/10 mb-4">
              <Footprints className="w-10 h-10 text-primary" />
            </div>
            <h2 className="text-xl font-bold font-[family-name:var(--font-space-grotesk)] text-primary">
              {aiResults.runnerLevel}
            </h2>
            <p className="text-text-secondary text-sm mt-2">
              {aiResults.runnerLevelExplanation}
            </p>
          </div>

          {/* Estimated Pace */}
          <div className="bg-surface rounded-2xl p-5 border border-border">
            <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wide mb-2">
              Estimated Easy Pace
            </h3>
            <p className="text-lg font-bold font-[family-name:var(--font-space-grotesk)]">
              {aiResults.estimatedPace}
            </p>
          </div>

          {/* Assessment Summary */}
          <div className="bg-surface rounded-2xl p-5 border border-border">
            <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wide mb-3">
              Your Personalized Assessment
            </h3>
            <div className="text-text-secondary text-sm leading-relaxed whitespace-pre-line">
              {aiResults.assessmentSummary}
            </div>
          </div>

          {/* Recommended Plan Duration */}
          <div className="bg-surface rounded-2xl p-5 border border-border">
            <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wide mb-2">
              Recommended Training Plan
            </h3>
            <p className="text-lg font-bold font-[family-name:var(--font-space-grotesk)]">
              {aiResults.recommendedPlanWeeks} weeks
            </p>
            <p className="text-text-secondary text-xs mt-1">
              Tailored to get you to: {data.runningGoal}
            </p>
          </div>

          {/* Gear Preview */}
          <div className="bg-surface rounded-2xl p-5 border border-border">
            <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wide mb-3">
              Initial Gear Recommendations
            </h3>
            <p className="text-text-secondary text-sm leading-relaxed whitespace-pre-line">
              {aiResults.gearRecommendations}
            </p>
          </div>

          {/* CTA Button */}
          <button
            onClick={() => router.push("/training")}
            className="w-full py-4 bg-primary text-background font-semibold text-base rounded-2xl hover:bg-primary-hover transition-colors"
          >
            Generate My Training Plan
          </button>
        </div>
      </div>
    );
  }

  // Quiz Steps
  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="max-w-lg mx-auto">
        {/* Progress Bar */}
        <ProgressBar currentStep={step} totalSteps={totalSteps} />

        {/* Step Content */}
        <div className="mt-8 space-y-6">
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold font-[family-name:var(--font-space-grotesk)]">
                  About You
                </h2>
                <p className="text-text-secondary text-sm mt-1">
                  Let&apos;s start with the basics so we can personalize everything for
                  you.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1.5">
                    Name
                  </label>
                  <input
                    type="text"
                    value={data.name}
                    onChange={(e) => update({ name: e.target.value })}
                    placeholder="Your name"
                    className="w-full px-4 py-3 bg-surface border border-border rounded-xl text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1.5">
                    Age
                  </label>
                  <input
                    type="number"
                    value={data.age}
                    onChange={(e) => update({ age: e.target.value })}
                    placeholder="25"
                    min="13"
                    max="99"
                    className="w-full px-4 py-3 bg-surface border border-border rounded-xl text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1.5">
                    Gender
                  </label>
                  <select
                    value={data.gender}
                    onChange={(e) => update({ gender: e.target.value })}
                    className="w-full px-4 py-3 bg-surface border border-border rounded-xl text-text-primary focus:outline-none focus:border-primary text-sm"
                  >
                    <option value="">Select...</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Non-binary">Non-binary</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-sm font-medium text-text-secondary">
                      Height
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        update({
                          heightUnit: data.heightUnit === "cm" ? "ft" : "cm",
                        })
                      }
                      className="text-xs text-primary font-medium"
                    >
                      Switch to {data.heightUnit === "cm" ? "ft/in" : "cm"}
                    </button>
                  </div>
                  {data.heightUnit === "cm" ? (
                    <input
                      type="number"
                      value={data.heightCm}
                      onChange={(e) => update({ heightCm: e.target.value })}
                      placeholder="170"
                      className="w-full px-4 py-3 bg-surface border border-border rounded-xl text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary text-sm"
                    />
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={data.heightFeet}
                        onChange={(e) =>
                          update({ heightFeet: e.target.value })
                        }
                        placeholder="5"
                        className="flex-1 px-4 py-3 bg-surface border border-border rounded-xl text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary text-sm"
                      />
                      <span className="flex items-center text-text-muted text-sm">
                        ft
                      </span>
                      <input
                        type="number"
                        value={data.heightInches}
                        onChange={(e) =>
                          update({ heightInches: e.target.value })
                        }
                        placeholder="8"
                        className="flex-1 px-4 py-3 bg-surface border border-border rounded-xl text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary text-sm"
                      />
                      <span className="flex items-center text-text-muted text-sm">
                        in
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-sm font-medium text-text-secondary">
                      Weight
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        update({
                          weightUnit: data.weightUnit === "kg" ? "lbs" : "kg",
                        })
                      }
                      className="text-xs text-primary font-medium"
                    >
                      Switch to {data.weightUnit === "kg" ? "lbs" : "kg"}
                    </button>
                  </div>
                  {data.weightUnit === "kg" ? (
                    <input
                      type="number"
                      value={data.weightKg}
                      onChange={(e) => update({ weightKg: e.target.value })}
                      placeholder="70"
                      className="w-full px-4 py-3 bg-surface border border-border rounded-xl text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary text-sm"
                    />
                  ) : (
                    <input
                      type="number"
                      value={data.weightLbs}
                      onChange={(e) => update({ weightLbs: e.target.value })}
                      placeholder="155"
                      className="w-full px-4 py-3 bg-surface border border-border rounded-xl text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary text-sm"
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold font-[family-name:var(--font-space-grotesk)]">
                  Fitness Background
                </h2>
                <p className="text-text-secondary text-sm mt-1">
                  No judgment here — we just want to understand where you&apos;re
                  starting from.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-3">
                    Current activity level
                  </label>
                  <div className="space-y-2">
                    <SelectCard
                      label="Sedentary"
                      description="I sit most of the day"
                      selected={data.activityLevel === "Sedentary"}
                      onClick={() => update({ activityLevel: "Sedentary" })}
                    />
                    <SelectCard
                      label="Lightly Active"
                      description="I walk or do light activity a few times a week"
                      selected={data.activityLevel === "Lightly Active"}
                      onClick={() => update({ activityLevel: "Lightly Active" })}
                    />
                    <SelectCard
                      label="Moderately Active"
                      description="I exercise 3-4 times a week"
                      selected={data.activityLevel === "Moderately Active"}
                      onClick={() =>
                        update({ activityLevel: "Moderately Active" })
                      }
                    />
                    <SelectCard
                      label="Very Active"
                      description="I exercise almost every day"
                      selected={data.activityLevel === "Very Active"}
                      onClick={() => update({ activityLevel: "Very Active" })}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-3">
                    Any prior running experience?
                  </label>
                  <div className="space-y-2">
                    <SelectCard
                      label="Never run before"
                      description="Complete beginner"
                      selected={data.runningExperience === "Never run before"}
                      onClick={() =>
                        update({ runningExperience: "Never run before" })
                      }
                    />
                    <SelectCard
                      label="I've jogged a few times"
                      description="Tried it out casually"
                      selected={
                        data.runningExperience === "Jogged a few times"
                      }
                      onClick={() =>
                        update({ runningExperience: "Jogged a few times" })
                      }
                    />
                    <SelectCard
                      label="I used to run but stopped"
                      description="Had a running phase but fell off"
                      selected={
                        data.runningExperience === "Used to run but stopped"
                      }
                      onClick={() =>
                        update({
                          runningExperience: "Used to run but stopped",
                        })
                      }
                    />
                    <SelectCard
                      label="I run occasionally"
                      description="Every now and then"
                      selected={data.runningExperience === "Run occasionally"}
                      onClick={() =>
                        update({ runningExperience: "Run occasionally" })
                      }
                    />
                  </div>
                </div>

                {data.runningExperience !== "Never run before" &&
                  data.runningExperience !== "" && (
                    <div>
                      <label className="block text-sm font-medium text-text-secondary mb-1.5">
                        What&apos;s the longest distance you&apos;ve run? (optional)
                      </label>
                      <input
                        type="text"
                        value={data.longestDistance}
                        onChange={(e) =>
                          update({ longestDistance: e.target.value })
                        }
                        placeholder="e.g., 2km, 1 mile, around the block"
                        className="w-full px-4 py-3 bg-surface border border-border rounded-xl text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary text-sm"
                      />
                    </div>
                  )}

                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-3">
                    Do you currently do any other exercise?
                  </label>
                  <ChipSelect
                    options={[
                      "Walking",
                      "Gym/Weights",
                      "Cycling",
                      "Swimming",
                      "Yoga",
                      "Sports",
                      "None",
                    ]}
                    selected={data.otherExercises}
                    onChange={(selected) =>
                      update({ otherExercises: selected })
                    }
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold font-[family-name:var(--font-space-grotesk)]">
                  Health & Limitations
                </h2>
                <p className="text-text-secondary text-sm mt-1">
                  Your safety comes first. This helps us build a plan that works
                  for your body.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1.5">
                    Do you have any injuries or physical limitations? (optional)
                  </label>
                  <textarea
                    value={data.injuries}
                    onChange={(e) => update({ injuries: e.target.value })}
                    placeholder="e.g., bad knees, recovering from ankle sprain, asthma"
                    rows={3}
                    className="w-full px-4 py-3 bg-surface border border-border rounded-xl text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary text-sm resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-3">
                    Are you currently under any medical restrictions for
                    exercise?
                  </label>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        update({ medicalRestrictions: false })
                      }
                      className={`flex-1 py-3 rounded-xl border-2 text-sm font-medium ${
                        !data.medicalRestrictions
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-surface text-text-secondary"
                      }`}
                    >
                      No
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        update({ medicalRestrictions: true })
                      }
                      className={`flex-1 py-3 rounded-xl border-2 text-sm font-medium ${
                        data.medicalRestrictions
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-surface text-text-secondary"
                      }`}
                    >
                      Yes
                    </button>
                  </div>
                  {data.medicalRestrictions && (
                    <div className="mt-3 space-y-3">
                      <div className="bg-secondary/10 border border-secondary/30 rounded-xl p-3">
                        <p className="text-secondary text-xs">
                          We recommend consulting your doctor before starting a
                          running program. StrideAI provides general guidance
                          only.
                        </p>
                      </div>
                      <textarea
                        value={data.medicalDetails}
                        onChange={(e) =>
                          update({ medicalDetails: e.target.value })
                        }
                        placeholder="Please describe your restrictions..."
                        rows={3}
                        className="w-full px-4 py-3 bg-surface border border-border rounded-xl text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary text-sm resize-none"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-3">
                    What type of surface will you mostly run on?
                  </label>
                  <div className="space-y-2">
                    <SelectCard
                      label="Road / Pavement"
                      description="Streets, sidewalks, paved paths"
                      selected={data.runningSurface === "Road/Pavement"}
                      onClick={() =>
                        update({ runningSurface: "Road/Pavement" })
                      }
                    />
                    <SelectCard
                      label="Trail / Dirt"
                      description="Parks, trails, unpaved paths"
                      selected={data.runningSurface === "Trail/Dirt"}
                      onClick={() =>
                        update({ runningSurface: "Trail/Dirt" })
                      }
                    />
                    <SelectCard
                      label="Treadmill"
                      description="Indoor running at the gym or home"
                      selected={data.runningSurface === "Treadmill"}
                      onClick={() =>
                        update({ runningSurface: "Treadmill" })
                      }
                    />
                    <SelectCard
                      label="Mix of surfaces"
                      description="A bit of everything"
                      selected={data.runningSurface === "Mix of surfaces"}
                      onClick={() =>
                        update({ runningSurface: "Mix of surfaces" })
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold font-[family-name:var(--font-space-grotesk)]">
                  Your Goal
                </h2>
                <p className="text-text-secondary text-sm mt-1">
                  Dream big — we&apos;ll help you get there step by step.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-3">
                    What&apos;s your running goal?
                  </label>
                  <div className="space-y-2">
                    <SelectCard
                      label="Complete my first 5K"
                      description="3.1 miles — a great starting goal"
                      selected={data.runningGoal === "First 5K"}
                      onClick={() => update({ runningGoal: "First 5K" })}
                      icon={<span>🏃</span>}
                    />
                    <SelectCard
                      label="Run a 10K"
                      description="6.2 miles — double the fun"
                      selected={data.runningGoal === "10K"}
                      onClick={() => update({ runningGoal: "10K" })}
                      icon={<span>🏅</span>}
                    />
                    <SelectCard
                      label="Finish a half marathon"
                      description="13.1 miles — a serious achievement"
                      selected={data.runningGoal === "Half Marathon"}
                      onClick={() => update({ runningGoal: "Half Marathon" })}
                      icon={<span>🏆</span>}
                    />
                    <SelectCard
                      label="Run a full marathon"
                      description="26.2 miles — the ultimate challenge"
                      selected={data.runningGoal === "Marathon"}
                      onClick={() => update({ runningGoal: "Marathon" })}
                      icon={<span>👑</span>}
                    />
                    <SelectCard
                      label="Just get fit — no race goal"
                      description="Run for health and enjoyment"
                      selected={data.runningGoal === "General Fitness"}
                      onClick={() =>
                        update({ runningGoal: "General Fitness" })
                      }
                      icon={<span>💪</span>}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1.5">
                    Do you have a target date? (optional)
                  </label>
                  <p className="text-xs text-text-muted mb-2">
                    Having a race date helps us build your plan
                  </p>
                  <input
                    type="date"
                    value={data.targetDate}
                    onChange={(e) => update({ targetDate: e.target.value })}
                    className="w-full px-4 py-3 bg-surface border border-border rounded-xl text-text-primary focus:outline-none focus:border-primary text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-3">
                    How many days per week can you commit?
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {["3", "4", "5", "6"].map((days) => (
                      <button
                        key={days}
                        type="button"
                        onClick={() =>
                          update({ trainingDaysPerWeek: days })
                        }
                        className={`py-3 rounded-xl border-2 text-sm font-medium ${
                          data.trainingDaysPerWeek === days
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-surface text-text-secondary"
                        }`}
                      >
                        {days} days
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-3">
                    Preferred time of day to run
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {["Morning", "Afternoon", "Evening", "No preference"].map(
                      (time) => (
                        <button
                          key={time}
                          type="button"
                          onClick={() => update({ preferredTime: time })}
                          className={`py-3 rounded-xl border-2 text-sm font-medium ${
                            data.preferredTime === time
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border bg-surface text-text-secondary"
                          }`}
                        >
                          {time}
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold font-[family-name:var(--font-space-grotesk)]">
                  Gear Check
                </h2>
                <p className="text-text-secondary text-sm mt-1">
                  Good shoes make all the difference. Let&apos;s see where you&apos;re at.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-3">
                    Do you have running shoes?
                  </label>
                  <div className="space-y-2">
                    <SelectCard
                      label="No"
                      description="I don't have running shoes yet"
                      selected={data.hasRunningShoes === "No"}
                      onClick={() => update({ hasRunningShoes: "No" })}
                    />
                    <SelectCard
                      label="Yes, but they're old or general trainers"
                      description="Not specifically designed for running"
                      selected={
                        data.hasRunningShoes === "Old or general trainers"
                      }
                      onClick={() =>
                        update({
                          hasRunningShoes: "Old or general trainers",
                        })
                      }
                    />
                    <SelectCard
                      label="Yes, proper running shoes"
                      description="Bought specifically for running"
                      selected={
                        data.hasRunningShoes === "Proper running shoes"
                      }
                      onClick={() =>
                        update({ hasRunningShoes: "Proper running shoes" })
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-3">
                    Foot arch type (if you know it)
                  </label>
                  <div className="space-y-2">
                    <SelectCard
                      label="Flat / Low arch"
                      description="Your whole foot touches the ground"
                      selected={data.footArchType === "Flat/Low arch"}
                      onClick={() =>
                        update({ footArchType: "Flat/Low arch" })
                      }
                    />
                    <SelectCard
                      label="Normal / Medium arch"
                      description="A visible curve on the inside of your foot"
                      selected={data.footArchType === "Normal/Medium arch"}
                      onClick={() =>
                        update({ footArchType: "Normal/Medium arch" })
                      }
                    />
                    <SelectCard
                      label="High arch"
                      description="A very pronounced curve"
                      selected={data.footArchType === "High arch"}
                      onClick={() =>
                        update({ footArchType: "High arch" })
                      }
                    />
                    <SelectCard
                      label="Not sure"
                      description="That's okay — we'll help you figure it out"
                      selected={data.footArchType === "Not sure"}
                      onClick={() =>
                        update({ footArchType: "Not sure" })
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-3">
                    Any known pronation issues?
                  </label>
                  <div className="space-y-2">
                    <SelectCard
                      label="Overpronation"
                      description="Foot rolls inward excessively"
                      selected={data.pronation === "Overpronation"}
                      onClick={() =>
                        update({ pronation: "Overpronation" })
                      }
                    />
                    <SelectCard
                      label="Underpronation / Supination"
                      description="Foot rolls outward"
                      selected={data.pronation === "Underpronation"}
                      onClick={() =>
                        update({ pronation: "Underpronation" })
                      }
                    />
                    <SelectCard
                      label="Neutral"
                      description="Normal foot roll pattern"
                      selected={data.pronation === "Neutral"}
                      onClick={() => update({ pronation: "Neutral" })}
                    />
                    <SelectCard
                      label="Don't know what this means"
                      description="Totally fine — most beginners don't!"
                      selected={data.pronation === "Don't know"}
                      onClick={() =>
                        update({ pronation: "Don't know" })
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between mt-8 pb-8">
          {step > 1 ? (
            <button
              onClick={() => setStep((s) => s - 1)}
              className="flex items-center gap-1.5 px-4 py-2.5 text-text-secondary hover:text-text-primary text-sm font-medium"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>
          ) : (
            <div />
          )}

          {step < totalSteps ? (
            <button
              onClick={() => setStep((s) => s + 1)}
              disabled={!canProceed()}
              className="flex items-center gap-1.5 px-6 py-2.5 bg-primary text-background font-medium text-sm rounded-xl hover:bg-primary-hover disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={!canProceed()}
              className="px-6 py-2.5 bg-primary text-background font-medium text-sm rounded-xl hover:bg-primary-hover disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Analyze My Profile
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
