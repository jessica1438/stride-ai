import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const getByClerkId = query({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();
  },
});

export const create = mutation({
  args: {
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    imageUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();

    if (existing) return existing._id;

    return await ctx.db.insert("users", {
      ...args,
      unitPreference: "metric",
      subscriptionStatus: "trial",
      trialStartDate: Date.now(),
      createdAt: Date.now(),
    });
  },
});

export const updateUnitPreference = mutation({
  args: {
    userId: v.id("users"),
    unitPreference: v.union(v.literal("metric"), v.literal("imperial")),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.userId, {
      unitPreference: args.unitPreference,
    });
  },
});

export const updateSubscription = mutation({
  args: {
    userId: v.id("users"),
    subscriptionStatus: v.union(
      v.literal("trial"),
      v.literal("active"),
      v.literal("expired"),
      v.literal("cancelled")
    ),
    polarSubscriptionId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.userId, {
      subscriptionStatus: args.subscriptionStatus,
      polarSubscriptionId: args.polarSubscriptionId,
    });
  },
});
