import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const getByPlanId = query({
  args: { planId: v.id("trainingPlans") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("trainingSessions")
      .withIndex("by_plan_id", (q) => q.eq("planId", args.planId))
      .collect();
  },
});

export const getByPlanAndWeek = query({
  args: { planId: v.id("trainingPlans"), week: v.number() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("trainingSessions")
      .withIndex("by_plan_week", (q) =>
        q.eq("planId", args.planId).eq("week", args.week)
      )
      .collect();
  },
});

export const getByUserId = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("trainingSessions")
      .withIndex("by_user_id", (q) => q.eq("userId", args.userId))
      .collect();
  },
});

export const createBatch = mutation({
  args: {
    sessions: v.array(
      v.object({
        planId: v.id("trainingPlans"),
        userId: v.id("users"),
        week: v.number(),
        day: v.number(),
        dayOfWeek: v.string(),
        sessionType: v.string(),
        title: v.string(),
        description: v.string(),
        durationMinutes: v.optional(v.number()),
        distanceKm: v.optional(v.number()),
        targetPaceMin: v.optional(v.string()),
        targetPaceMax: v.optional(v.string()),
        isRestDay: v.boolean(),
      })
    ),
  },
  handler: async (ctx, args) => {
    const ids = [];
    for (const session of args.sessions) {
      const id = await ctx.db.insert("trainingSessions", {
        ...session,
        completed: false,
      });
      ids.push(id);
    }
    return ids;
  },
});

export const markCompleted = mutation({
  args: { sessionId: v.id("trainingSessions") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.sessionId, {
      completed: true,
      completedAt: Date.now(),
    });
  },
});
