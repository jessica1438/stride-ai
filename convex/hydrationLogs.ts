import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const getByUserAndDate = query({
  args: { userId: v.id("users"), date: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("hydrationLogs")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", args.userId).eq("date", args.date)
      )
      .first();
  },
});

export const upsert = mutation({
  args: {
    userId: v.id("users"),
    date: v.string(),
    glasses: v.number(),
    targetGlasses: v.number(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("hydrationLogs")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", args.userId).eq("date", args.date)
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, { glasses: args.glasses });
      return existing._id;
    }

    return await ctx.db.insert("hydrationLogs", args);
  },
});
