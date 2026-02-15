import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const getByUserId = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("gearChecklist")
      .withIndex("by_user_id", (q) => q.eq("userId", args.userId))
      .collect();
  },
});

export const create = mutation({
  args: {
    userId: v.id("users"),
    itemName: v.string(),
    category: v.string(),
    priority: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("gearChecklist", {
      ...args,
      checked: false,
    });
  },
});

export const toggle = mutation({
  args: { itemId: v.id("gearChecklist") },
  handler: async (ctx, args) => {
    const item = await ctx.db.get(args.itemId);
    if (item) {
      await ctx.db.patch(args.itemId, { checked: !item.checked });
    }
  },
});
