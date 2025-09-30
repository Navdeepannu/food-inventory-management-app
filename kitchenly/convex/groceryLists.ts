import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Helper function to add activity
async function addActivity(
  ctx: any,
  familyId: string,
  userId: string,
  activityType: string,
  details: any,
) {
  await ctx.db.insert("activityFeed", {
    familyId,
    userId,
    activityType,
    details,
    timestamp: Date.now(),
    metadata: {},
  });
}

// GROCERY LIST QUERIES

// Get all grocery lists accessible to a user (owned + family shared)
export const getAllAccessibleGroceryLists = query({
  args: {
    userId: v.string(),
    status: v.optional(v.string()), // "active", "completed", "archived"
  },
  handler: async (ctx, args) => {
    // Get user's own lists
    const ownedLists = await ctx.db
      .query("groceryLists")
      .withIndex("by_owner", (q) => q.eq("ownerId", args.userId))
      .collect();

    // Get user's families
    const userFamilies = await ctx.db
      .query("familyMembers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    // Get all family grocery lists
    const familyLists = [];
    for (const familyMember of userFamilies) {
      const lists = await ctx.db
        .query("groceryLists")
        .withIndex("by_family", (q) => q.eq("familyId", familyMember.familyId))
        .collect();
      familyLists.push(...lists);
    }

    // Combine and deduplicate (remove owned lists that are already in family lists)
    const allLists = [...ownedLists];
    const ownedIds = new Set(ownedLists.map((list) => list._id));

    for (const familyList of familyLists) {
      if (!ownedIds.has(familyList._id)) {
        allLists.push(familyList);
      }
    }

    // Apply status filter
    let filteredLists = allLists;
    if (args.status) {
      filteredLists = allLists.filter((list) => list.status === args.status);
    }

    return filteredLists.sort((a, b) => b.createdAt - a.createdAt);
  },
});

// Get all grocery lists for a user or family
export const getGroceryLists = query({
  args: {
    userId: v.string(),
    familyId: v.optional(v.string()),
    status: v.optional(v.string()), // "active", "completed", "archived"
  },
  handler: async (ctx, args) => {
    let results;

    if (args.familyId) {
      results = await ctx.db
        .query("groceryLists")
        .withIndex("by_family", (q) => q.eq("familyId", args.familyId))
        .collect();
    } else {
      results = await ctx.db
        .query("groceryLists")
        .withIndex("by_owner", (q) => q.eq("ownerId", args.userId))
        .collect();
    }

    if (args.status) {
      results = results.filter((list) => list.status === args.status);
    }

    return results.sort((a, b) => b.createdAt - a.createdAt);
  },
});

// Get grocery list with items
export const getGroceryListWithItems = query({
  args: { listId: v.id("groceryLists") },
  handler: async (ctx, args) => {
    const list = await ctx.db.get(args.listId);
    if (!list) return null;

    const items = await ctx.db
      .query("groceryListItems")
      .withIndex("by_list", (q) => q.eq("listId", args.listId))
      .collect();

    return {
      ...list,
      items: items.sort((a, b) => a.sortOrder - b.sortOrder),
    };
  },
});

// Get smart suggestions for grocery items
export const getGroceryItemSuggestions = query({
  args: {
    userId: v.string(),
    searchTerm: v.optional(v.string()),
    category: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 10;

    // Get user's frequent items
    const userSuggestions = await ctx.db
      .query("userSuggestions")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .filter((q) => q.eq(q.field("isActive"), true))
      .order("desc")
      .take(limit);

    // Get common grocery items
    let commonItems = await ctx.db
      .query("commonGroceryItems")
      .withIndex("by_popularity", (q) => q.gte("usageCount", 1))
      .order("desc")
      .take(limit);

    // Filter by category if specified
    if (args.category) {
      commonItems = commonItems.filter(
        (item) => item.category === args.category,
      );
    }

    // Filter by search term if specified
    if (args.searchTerm) {
      const searchLower = args.searchTerm.toLowerCase();
      commonItems = commonItems.filter(
        (item) =>
          item.name.toLowerCase().includes(searchLower) ||
          item.keywords.some((keyword) =>
            keyword.toLowerCase().includes(searchLower),
          ),
      );
    }

    return {
      userSuggestions: userSuggestions.map((s) => ({
        name: s.itemName,
        category: s.category,
        confidence: s.confidence,
        frequency: s.frequency,
        metadata: s.metadata,
        type: "user_suggestion",
      })),
      commonItems: commonItems.map((item) => ({
        name: item.name,
        category: item.category,
        defaultUnit: item.defaultUnit,
        defaultExpiryDays: item.defaultExpiryDays,
        usageCount: item.usageCount,
        type: "common_item",
      })),
    };
  },
});

// GROCERY LIST MUTATIONS

// Create a new grocery list
export const createGroceryList = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    ownerId: v.string(),
    familyId: v.optional(v.string()),
    isShared: v.optional(v.boolean()),
    dueDate: v.optional(v.number()),
    estimatedBudget: v.optional(v.number()),
    store: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    const listId = await ctx.db.insert("groceryLists", {
      name: args.name,
      description: args.description,
      ownerId: args.ownerId,
      familyId: args.familyId,
      isShared: args.isShared || false,
      status: "active",
      dueDate: args.dueDate,
      estimatedBudget: args.estimatedBudget,
      actualCost: undefined,
      store: args.store,
      notes: undefined,
      createdAt: now,
      updatedAt: now,
      completedAt: undefined,
    });

    // Add to activity feed if family list
    if (args.familyId) {
      await ctx.db.insert("activityFeed", {
        familyId: args.familyId,
        userId: args.ownerId,
        action: "created_list",
        entityType: "grocery_list",
        entityId: listId,
        entityName: args.name,
        metadata: {
          listName: args.name,
        },
        createdAt: now,
      });
    }

    return listId;
  },
});

// Add item to grocery list with smart suggestions
export const addGroceryListItem = mutation({
  args: {
    listId: v.id("groceryLists"),
    name: v.string(),
    category: v.optional(v.string()),
    quantity: v.number(),
    unit: v.string(),
    priority: v.optional(v.string()),
    estimatedPrice: v.optional(v.number()),
    brand: v.optional(v.string()),
    notes: v.optional(v.string()),
    barcode: v.optional(v.string()),
    addedBy: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    // Get current items count for sort order
    const existingItems = await ctx.db
      .query("groceryListItems")
      .withIndex("by_list", (q) => q.eq("listId", args.listId))
      .collect();

    // Auto-detect category if not provided
    let category = args.category;
    if (!category) {
      const commonItem = await ctx.db
        .query("commonGroceryItems")
        .withIndex("by_name", (q) => q.eq("name", args.name))
        .first();
      category = commonItem?.category || "Other";
    }

    const itemId = await ctx.db.insert("groceryListItems", {
      listId: args.listId,
      name: args.name,
      category,
      quantity: args.quantity,
      unit: args.unit,
      priority: args.priority || "medium",
      estimatedPrice: args.estimatedPrice,
      actualPrice: undefined,
      brand: args.brand,
      notes: args.notes,
      barcode: args.barcode,
      isCompleted: false,
      isPurchased: false,
      addedBy: args.addedBy,
      completedBy: undefined,
      purchasedAt: undefined,
      sortOrder: existingItems.length,
      createdAt: now,
      updatedAt: now,
    });

    // Update grocery list timestamp
    await ctx.db.patch(args.listId, { updatedAt: now });

    // Update common item usage if it exists
    const commonItem = await ctx.db
      .query("commonGroceryItems")
      .withIndex("by_name", (q) => q.eq("name", args.name))
      .first();

    if (commonItem) {
      await ctx.db.patch(commonItem._id, {
        usageCount: commonItem.usageCount + 1,
        lastUsed: now,
      });
    } else {
      // Create new common item
      await ctx.db.insert("commonGroceryItems", {
        name: args.name,
        category: category || "Other",
        commonBrands: args.brand ? [args.brand] : [],
        defaultUnit: args.unit,
        averagePrice: args.estimatedPrice,
        barcode: args.barcode,
        defaultExpiryDays: undefined,
        keywords: [args.name.toLowerCase()],
        nutritionInfo: undefined,
        isGlobal: false,
        addedBy: args.addedBy,
        usageCount: 1,
        lastUsed: now,
        createdAt: now,
      });
    }

    // Update user suggestions
    await updateUserSuggestion(ctx, args.addedBy, args.name, category);

    // Add to activity feed
    const list = await ctx.db.get(args.listId);
    if (list?.familyId) {
      await ctx.db.insert("activityFeed", {
        familyId: list.familyId,
        userId: args.addedBy,
        action: "added_item",
        entityType: "grocery_list_item",
        entityId: itemId,
        entityName: args.name,
        metadata: {
          listName: list.name,
          quantity: args.quantity,
          newValue: `${args.quantity} ${args.unit}`,
        },
        createdAt: now,
      });
    }

    return itemId;
  },
});

// Mark grocery list item as purchased and optionally move to inventory
export const markItemAsPurchased = mutation({
  args: {
    itemId: v.id("groceryListItems"),
    actualPrice: v.optional(v.number()),
    purchasedBy: v.string(),
    moveToInventory: v.optional(v.boolean()),
    location: v.optional(v.string()),
    expirationDate: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const item = await ctx.db.get(args.itemId);
    if (!item) throw new Error("Item not found");

    // Update grocery list item
    await ctx.db.patch(args.itemId, {
      isPurchased: true,
      isCompleted: true,
      actualPrice: args.actualPrice,
      completedBy: args.purchasedBy,
      purchasedAt: now,
      updatedAt: now,
    });

    // Move to inventory if requested
    if (args.moveToInventory) {
      const list = await ctx.db.get(item.listId);
      if (!list) throw new Error("List not found");

      // Get smart expiry date
      let expirationDate = args.expirationDate;
      if (!expirationDate) {
        const commonItem = await ctx.db
          .query("commonGroceryItems")
          .withIndex("by_name", (q) => q.eq("name", item.name))
          .first();

        if (commonItem?.defaultExpiryDays) {
          expirationDate =
            now + commonItem.defaultExpiryDays * 24 * 60 * 60 * 1000;
        }
      }

      await ctx.db.insert("foodItems", {
        name: item.name,
        description: undefined,
        category: item.category || "Other",
        quantity: item.quantity,
        unit: item.unit,
        purchaseDate: now,
        expirationDate,
        location: args.location,
        barcode: item.barcode,
        brand: item.brand,
        notes: item.notes,
        userId: args.purchasedBy,
        familyId: list.familyId,
        addedBy: args.purchasedBy,
        groceryListItemId: args.itemId,
        createdAt: now,
        updatedAt: now,
      });
    }

    // Add to activity feed
    const list = await ctx.db.get(item.listId);
    if (list?.familyId) {
      await ctx.db.insert("activityFeed", {
        familyId: list.familyId,
        userId: args.purchasedBy,
        action: "purchased_item",
        entityType: "grocery_list_item",
        entityId: args.itemId,
        entityName: item.name,
        metadata: {
          listName: list.name,
          quantity: item.quantity,
          actualPrice: args.actualPrice,
        },
        createdAt: now,
      });
    }

    return args.itemId;
  },
});

// Helper function to update user suggestions
async function updateUserSuggestion(
  ctx: any,
  userId: string,
  itemName: string,
  category?: string,
) {
  const existing = await ctx.db
    .query("userSuggestions")
    .withIndex("by_user", (q: any) => q.eq("userId", userId))
    .filter((q: any) => q.eq(q.field("itemName"), itemName))
    .first();

  const now = Date.now();

  if (existing) {
    await ctx.db.patch(existing._id, {
      frequency: existing.frequency + 1,
      confidence: Math.min(existing.confidence + 0.1, 1.0),
      lastPurchased: now,
      updatedAt: now,
    });
  } else {
    await ctx.db.insert("userSuggestions", {
      userId,
      type: "frequent_item",
      itemName,
      category,
      confidence: 0.1,
      frequency: 1,
      lastPurchased: now,
      seasonality: undefined,
      triggerItems: undefined,
      metadata: {
        averageQuantity: 1,
        preferredBrand: undefined,
        averageDaysBetween: undefined,
      },
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
  }
}

// Complete grocery list
export const completeGroceryList = mutation({
  args: {
    listId: v.id("groceryLists"),
    actualCost: v.optional(v.number()),
    completedBy: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    await ctx.db.patch(args.listId, {
      status: "completed",
      actualCost: args.actualCost,
      completedAt: now,
      updatedAt: now,
    });

    // Add to activity feed
    const list = await ctx.db.get(args.listId);
    if (list?.familyId) {
      await ctx.db.insert("activityFeed", {
        familyId: list.familyId,
        userId: args.completedBy,
        action: "completed_list",
        entityType: "grocery_list",
        entityId: args.listId,
        entityName: list.name,
        metadata: {
          listName: list.name,
          actualCost: args.actualCost,
        },
        createdAt: now,
      });
    }

    return args.listId;
  },
});

// Create grocery list from recipe
export const createGroceryListFromRecipe = mutation({
  args: {
    recipeId: v.id("recipes"),
    listName: v.string(),
    createdBy: v.string(),
    familyId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    // Get the recipe
    const recipe = await ctx.db.get(args.recipeId);
    if (!recipe) throw new Error("Recipe not found");

    // Get recipe ingredients
    const ingredients = await ctx.db
      .query("recipeIngredients")
      .withIndex("by_recipe", (q) => q.eq("recipeId", args.recipeId))
      .order("asc")
      .collect();

    // Create grocery list
    const listId = await ctx.db.insert("groceryLists", {
      name: args.listName,
      description: `Ingredients for ${recipe.name}`,
      ownerId: args.createdBy,
      familyId: args.familyId,
      isShared: !!args.familyId,
      status: "active",
      estimatedBudget: undefined,
      actualCost: undefined,
      store: undefined,
      notes: `Recipe: ${recipe.name}${recipe.sourceUrl ? ` - ${recipe.sourceUrl}` : ""}`,
      createdAt: now,
      updatedAt: now,
    });

    // Add ingredients as grocery list items
    for (let i = 0; i < ingredients.length; i++) {
      const ingredient = ingredients[i];

      // Skip optional ingredients by default (user can add them manually if needed)
      if (ingredient.isOptional) continue;

      await ctx.db.insert("groceryListItems", {
        listId,
        name: ingredient.name,
        category: ingredient.category || "Other",
        quantity: ingredient.quantity,
        unit: ingredient.unit,
        priority: "medium",
        estimatedPrice: undefined,
        actualPrice: undefined,
        notes: ingredient.notes,
        brand: undefined,
        barcode: undefined,
        isPurchased: false,
        isCompleted: false,
        addedBy: args.createdBy,
        completedBy: undefined,
        purchasedAt: undefined,
        sortOrder: i,
        createdAt: now,
        updatedAt: now,
      });
    }

    // Add to activity feed if part of family
    if (args.familyId) {
      await ctx.db.insert("activityFeed", {
        familyId: args.familyId,
        userId: args.createdBy,
        action: "created_list_from_recipe",
        entityType: "grocery_list",
        entityId: listId,
        entityName: args.listName,
        metadata: {
          listName: args.listName,
          newValue: recipe.name, // Store recipe name in newValue
          quantity: ingredients.filter((i) => !i.isOptional).length,
        },
        createdAt: now,
      });
    }

    return listId;
  },
});

// Delete a grocery list
export const deleteGroceryList = mutation({
  args: {
    listId: v.id("groceryLists"),
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    const list = await ctx.db.get(args.listId);
    if (!list) {
      throw new Error("Grocery list not found");
    }

    // Check if user owns the list or is a family member with access
    let hasAccess = list.ownerId === args.userId;

    if (!hasAccess && list.familyId) {
      const familyMember = await ctx.db
        .query("familyMembers")
        .withIndex("by_family_user", (q) =>
          q.eq("familyId", list.familyId! as any).eq("userId", args.userId),
        )
        .first();
      hasAccess = !!familyMember;
    }

    if (!hasAccess) {
      throw new Error("Not authorized to delete this grocery list");
    }

    // Delete all items in the list first
    const items = await ctx.db
      .query("groceryListItems")
      .withIndex("by_list", (q) => q.eq("listId", args.listId))
      .collect();

    for (const item of items) {
      await ctx.db.delete(item._id);
    }

    // Delete the list
    await ctx.db.delete(args.listId);

    // Add activity if it's a family list
    if (list.familyId) {
      await addActivity(
        ctx,
        list.familyId,
        args.userId,
        "deleted_grocery_list",
        {
          listName: list.name,
          itemCount: items.length,
        },
      );
    }

    return true;
  },
});
