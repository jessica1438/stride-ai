import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const getByUserId = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("assessments")
      .withIndex("by_user_id", (q) => q.eq("userId", args.userId))
      .order("desc")
      .first();
  },
});

export const create = mutation({
  args: {
    userId: v.id("users"),
    name: v.string(),
    age: v.number(),
    gender: v.string(),
    heightCm: v.number(),
    weightKg: v.number(),
    activityLevel: v.string(),
    runningExperience: v.string(),
    longestDistance: v.optional(v.string()),
    otherExercises: v.array(v.string()),
    injuries: v.optional(v.string()),
    medicalRestrictions: v.boolean(),
    medicalDetails: v.optional(v.string()),
    runningSurface: v.string(),
    runningGoal: v.string(),
    targetDate: v.optional(v.string()),
    trainingDaysPerWeek: v.number(),
    preferredTime: v.string(),
    hasRunningShoes: v.string(),
    footArchType: v.string(),
    pronation: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("assessments", {
      ...args,
      completedAt: Date.now(),
    });
  },
});

export const updateWithAIResults = mutation({
  args: {
    assessmentId: v.id("assessments"),
    runnerLevel: v.string(),
    runnerLevelExplanation: v.string(),
    estimatedPace: v.string(),
    assessmentSummary: v.string(),
    recommendedPlanWeeks: v.number(),
    gearRecommendations: v.string(),
  },
  handler: async (ctx, args) => {
    const { assessmentId, ...data } = args;
    await ctx.db.patch(assessmentId, data);
  },
});
