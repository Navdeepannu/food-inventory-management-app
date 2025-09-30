import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// FOOD ITEMS QUERIES

// Get all food items accessible to a user (owned + family shared)
export const getAllAccessibleFoodItems = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    // Get user's own items
    const ownedItems = await ctx.db
      .query("foodItems")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    // Get user's families
    const userFamilies = await ctx.db
      .query("familyMembers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    // Get all family food items
    const familyItems = [];
    for (const familyMember of userFamilies) {
      const items = await ctx.db
        .query("foodItems")
        .filter((q) => q.eq(q.field("familyId"), familyMember.familyId))
        .collect();
      familyItems.push(...items);
    }

    // Combine and deduplicate
    const allItems = [...ownedItems];
    const ownedIds = new Set(ownedItems.map((item) => item._id));

    for (const familyItem of familyItems) {
      if (!ownedIds.has(familyItem._id)) {
        allItems.push(familyItem);
      }
    }

    return allItems.sort((a, b) => b.createdAt - a.createdAt);
  },
});

// Get all food items for a user
export const getFoodItems = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("foodItems")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .order("desc")
      .collect();
  },
});

// Get food items by category
export const getFoodItemsByCategory = query({
  args: {
    userId: v.string(),
    category: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("foodItems")
      .withIndex("by_user_category", (q) =>
        q.eq("userId", args.userId).eq("category", args.category),
      )
      .collect();
  },
});

// Get expiring food items (within specified days)
export const getExpiringItems = query({
  args: {
    userId: v.string(),
    withinDays: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const daysToCheck = args.withinDays || 7;
    const futureTimestamp = Date.now() + daysToCheck * 24 * 60 * 60 * 1000;

    const items = await ctx.db
      .query("foodItems")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    return items.filter(
      (item) =>
        item.expirationDate &&
        item.expirationDate <= futureTimestamp &&
        item.expirationDate > Date.now(),
    );
  },
});

// Search food items by name
export const searchFoodItems = query({
  args: {
    userId: v.string(),
    searchTerm: v.string(),
  },
  handler: async (ctx, args) => {
    const items = await ctx.db
      .query("foodItems")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(args.searchTerm.toLowerCase()) ||
        (item.description &&
          item.description
            .toLowerCase()
            .includes(args.searchTerm.toLowerCase())) ||
        (item.brand &&
          item.brand.toLowerCase().includes(args.searchTerm.toLowerCase())),
    );
  },
});

// FOOD ITEMS MUTATIONS

// Add a new food item
export const addFoodItem = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    category: v.string(),
    quantity: v.number(),
    unit: v.string(),
    purchaseDate: v.number(),
    expirationDate: v.optional(v.number()),
    location: v.optional(v.string()),
    barcode: v.optional(v.string()),
    brand: v.optional(v.string()),
    notes: v.optional(v.string()),
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    return await ctx.db.insert("foodItems", {
      ...args,
      addedBy: args.userId, // Set addedBy to the userId
      createdAt: now,
      updatedAt: now,
    });
  },
});

// Update a food item
export const updateFoodItem = mutation({
  args: {
    id: v.id("foodItems"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    category: v.optional(v.string()),
    quantity: v.optional(v.number()),
    unit: v.optional(v.string()),
    purchaseDate: v.optional(v.number()),
    expirationDate: v.optional(v.number()),
    location: v.optional(v.string()),
    barcode: v.optional(v.string()),
    brand: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;

    return await ctx.db.patch(id, {
      ...updates,
      updatedAt: Date.now(),
    });
  },
});

// Delete a food item
export const deleteFoodItem = mutation({
  args: { id: v.id("foodItems") },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
  },
});

// Update quantity (for consumption tracking)
export const updateQuantity = mutation({
  args: {
    id: v.id("foodItems"),
    newQuantity: v.number(),
    consumedAmount: v.optional(v.number()),
    userId: v.string(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Update the food item quantity
    await ctx.db.patch(args.id, {
      quantity: args.newQuantity,
      updatedAt: Date.now(),
    });

    // Log consumption if specified
    if (args.consumedAmount && args.consumedAmount > 0) {
      await ctx.db.insert("consumptionLog", {
        foodItemId: args.id,
        quantityConsumed: args.consumedAmount,
        consumedAt: Date.now(),
        userId: args.userId,
        notes: args.notes,
      });
    }

    return args.id;
  },
});
