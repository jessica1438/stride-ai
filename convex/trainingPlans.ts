import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const getActiveByUserId = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("trainingPlans")
      .withIndex("by_user_id", (q) => q.eq("userId", args.userId))
      .order("desc")
      .first();
  },
});

export const create = mutation({
  args: {
    userId: v.id("users"),
    assessmentId: v.id("assessments"),
    goal: v.string(),
    totalWeeks: v.number(),
    startDate: v.string(),
    targetDate: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Cancel any existing active plans
    const existing = await ctx.db
      .query("trainingPlans")
      .withIndex("by_user_id", (q) => q.eq("userId", args.userId))
      .collect();

    for (const plan of existing) {
      if (plan.status === "active") {
        await ctx.db.patch(plan._id, { status: "cancelled" });
      }
    }

    return await ctx.db.insert("trainingPlans", {
      ...args,
      currentWeek: 1,
      status: "active",
      createdAt: Date.now(),
    });
  },
});

export const updateCurrentWeek = mutation({
  args: {
    planId: v.id("trainingPlans"),
    currentWeek: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.planId, { currentWeek: args.currentWeek });
  },
});
