import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const getByUserId = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("runLogs")
      .withIndex("by_user_id", (q) => q.eq("userId", args.userId))
      .order("desc")
      .collect();
  },
});

export const getRecentByUserId = query({
  args: { userId: v.id("users"), limit: v.number() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("runLogs")
      .withIndex("by_user_id", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(args.limit);
  },
});

export const create = mutation({
  args: {
    userId: v.id("users"),
    sessionId: v.optional(v.id("trainingSessions")),
    date: v.string(),
    distanceKm: v.number(),
    durationSeconds: v.number(),
    feelRating: v.optional(v.number()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const id = await ctx.db.insert("runLogs", {
      ...args,
      createdAt: Date.now(),
    });

    // Mark linked session as completed
    if (args.sessionId) {
      await ctx.db.patch(args.sessionId, {
        completed: true,
        completedAt: Date.now(),
      });
    }

    return id;
  },
});

export const updateAIFeedback = mutation({
  args: {
    runLogId: v.id("runLogs"),
    aiFeedback: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.runLogId, { aiFeedback: args.aiFeedback });
  },
});
