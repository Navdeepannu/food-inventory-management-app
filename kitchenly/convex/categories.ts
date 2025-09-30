import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// CATEGORY QUERIES

// Get all categories (default + user custom)
export const getCategories = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    // Get default categories and user's custom categories
    const defaultCategories = await ctx.db
      .query("categories")
      .withIndex("by_default", (q) => q.eq("isDefault", true))
      .collect();

    const userCategories = await ctx.db
      .query("categories")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .filter((q) => q.eq(q.field("isDefault"), false))
      .collect();

    return [...defaultCategories, ...userCategories];
  },
});

// CATEGORY MUTATIONS

// Create default categories (run once during setup)
export const createDefaultCategories = mutation({
  args: {},
  handler: async (ctx) => {
    const defaultCategories = [
      { name: "Dairy & Eggs", color: "#FEF3C7", icon: "🥛" },
      { name: "Meat & Poultry", color: "#FEE2E2", icon: "🥩" },
      { name: "Seafood", color: "#DBEAFE", icon: "🐟" },
      { name: "Vegetables", color: "#D1FAE5", icon: "🥕" },
      { name: "Fruits", color: "#FCE7F3", icon: "🍎" },
      { name: "Pantry & Dry Goods", color: "#F3E8FF", icon: "🍞" },
      { name: "Frozen Foods", color: "#E0F2FE", icon: "🧊" },
      { name: "Beverages", color: "#FEF7CD", icon: "🥤" },
      { name: "Snacks", color: "#FFE4E1", icon: "🍿" },
      { name: "Condiments & Sauces", color: "#F0FDF4", icon: "🍯" },
    ];

    for (const category of defaultCategories) {
      await ctx.db.insert("categories", {
        ...category,
        userId: "", // Empty for default categories
        isDefault: true,
        createdAt: Date.now(),
      });
    }

    return "Default categories created";
  },
});

// Add custom category
export const addCategory = mutation({
  args: {
    name: v.string(),
    color: v.optional(v.string()),
    icon: v.optional(v.string()),
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("categories", {
      ...args,
      isDefault: false,
      createdAt: Date.now(),
    });
  },
});

// Update category
export const updateCategory = mutation({
  args: {
    id: v.id("categories"),
    name: v.optional(v.string()),
    color: v.optional(v.string()),
    icon: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;
    return await ctx.db.patch(id, updates);
  },
});

// Delete category (only custom categories)
export const deleteCategory = mutation({
  args: { id: v.id("categories") },
  handler: async (ctx, args) => {
    const category = await ctx.db.get(args.id);
    if (category && !category.isDefault) {
      await ctx.db.delete(args.id);
      return true;
    }
    return false; // Cannot delete default categories
  },
});
