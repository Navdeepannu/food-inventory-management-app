import { v } from "convex/values";
import { query } from "./_generated/server";

// DASHBOARD ANALYTICS QUERIES

// Get dashboard overview stats
export const getDashboardStats = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    // Get all user's food items
    const allItems = await ctx.db
      .query("foodItems")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    const now = Date.now();
    const oneDayMs = 24 * 60 * 60 * 1000;
    const oneWeekMs = 7 * oneDayMs;

    // Calculate stats
    const totalItems = allItems.length;
    const totalQuantity = allItems.reduce(
      (sum, item) => sum + item.quantity,
      0,
    );

    // Items expiring soon (within 7 days)
    const expiringSoon = allItems.filter(
      (item) =>
        item.expirationDate &&
        item.expirationDate > now &&
        item.expirationDate <= now + oneWeekMs,
    );

    // Expired items
    const expiredItems = allItems.filter(
      (item) => item.expirationDate && item.expirationDate <= now,
    );

    // Low stock items (quantity <= 1)
    const lowStockItems = allItems.filter((item) => item.quantity <= 1);

    // Items by category
    const itemsByCategory = allItems.reduce(
      (acc, item) => {
        acc[item.category] = (acc[item.category] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    // Recent items (added in last 7 days)
    const recentItems = allItems.filter(
      (item) => item.createdAt > now - oneWeekMs,
    );

    return {
      totalItems,
      totalQuantity,
      expiringSoonCount: expiringSoon.length,
      expiredCount: expiredItems.length,
      lowStockCount: lowStockItems.length,
      itemsByCategory,
      recentItemsCount: recentItems.length,
      expiringSoonItems: expiringSoon.slice(0, 5), // Top 5 for preview
      expiredItems: expiredItems.slice(0, 5), // Top 5 for preview
      lowStockItems: lowStockItems.slice(0, 5), // Top 5 for preview
    };
  },
});

// Get consumption analytics
export const getConsumptionAnalytics = query({
  args: {
    userId: v.string(),
    days: v.optional(v.number()), // Default to 30 days
  },
  handler: async (ctx, args) => {
    const days = args.days || 30;
    const startDate = Date.now() - days * 24 * 60 * 60 * 1000;

    const consumptionLogs = await ctx.db
      .query("consumptionLog")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .filter((q) => q.gte(q.field("consumedAt"), startDate))
      .collect();

    // Group by date
    const consumptionByDate = consumptionLogs.reduce(
      (acc, log) => {
        const date = new Date(log.consumedAt).toISOString().split("T")[0];
        acc[date] = (acc[date] || 0) + log.quantityConsumed;
        return acc;
      },
      {} as Record<string, number>,
    );

    // Group by category (need to fetch food items)
    const foodItemIds = [
      ...new Set(consumptionLogs.map((log) => log.foodItemId)),
    ];
    const foodItems = await Promise.all(
      foodItemIds.map((id) => ctx.db.get(id)),
    );

    const consumptionByCategory = consumptionLogs.reduce(
      (acc, log) => {
        const foodItem = foodItems.find((item) => item?._id === log.foodItemId);
        if (foodItem) {
          acc[foodItem.category] =
            (acc[foodItem.category] || 0) + log.quantityConsumed;
        }
        return acc;
      },
      {} as Record<string, number>,
    );

    return {
      totalConsumed: consumptionLogs.reduce(
        (sum, log) => sum + log.quantityConsumed,
        0,
      ),
      consumptionByDate,
      consumptionByCategory,
      averageDaily:
        Object.values(consumptionByDate).reduce((sum, val) => sum + val, 0) /
        days,
    };
  },
});

// Get items by location
export const getItemsByLocation = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const items = await ctx.db
      .query("foodItems")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    return items.reduce(
      (acc, item) => {
        const location = item.location || "Unspecified";
        if (!acc[location]) {
          acc[location] = [];
        }
        acc[location].push(item);
        return acc;
      },
      {} as Record<string, any[]>,
    );
  },
});

// Get waste analytics (expired items)
export const getWasteAnalytics = query({
  args: {
    userId: v.string(),
    days: v.optional(v.number()), // Default to 30 days
  },
  handler: async (ctx, args) => {
    const days = args.days || 30;
    const startDate = Date.now() - days * 24 * 60 * 60 * 1000;
    const now = Date.now();

    const items = await ctx.db
      .query("foodItems")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    // Items that expired in the specified period
    const expiredItems = items.filter(
      (item) =>
        item.expirationDate &&
        item.expirationDate <= now &&
        item.expirationDate >= startDate,
    );

    const wasteByCategory = expiredItems.reduce(
      (acc, item) => {
        acc[item.category] = (acc[item.category] || 0) + item.quantity;
        return acc;
      },
      {} as Record<string, number>,
    );

    const totalWastedQuantity = expiredItems.reduce(
      (sum, item) => sum + item.quantity,
      0,
    );

    return {
      expiredItemsCount: expiredItems.length,
      totalWastedQuantity,
      wasteByCategory,
      expiredItems: expiredItems.slice(0, 10), // Recent expired items
    };
  },
});
