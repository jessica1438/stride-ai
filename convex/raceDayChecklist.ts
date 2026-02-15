import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const getByUserId = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("raceDayChecklist")
      .withIndex("by_user_id", (q) => q.eq("userId", args.userId))
      .collect();
  },
});

export const create = mutation({
  args: {
    userId: v.id("users"),
    itemName: v.string(),
    category: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("raceDayChecklist", {
      ...args,
      checked: false,
    });
  },
});

export const toggle = mutation({
  args: { itemId: v.id("raceDayChecklist") },
  handler: async (ctx, args) => {
    const item = await ctx.db.get(args.itemId);
    if (item) {
      await ctx.db.patch(args.itemId, { checked: !item.checked });
    }
  },
});

export const deleteByUserId = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const items = await ctx.db
      .query("raceDayChecklist")
      .withIndex("by_user_id", (q) => q.eq("userId", args.userId))
      .collect();
    for (const item of items) {
      await ctx.db.delete(item._id);
    }
  },
});
