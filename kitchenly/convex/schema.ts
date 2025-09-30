import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // Food items in the inventory
  foodItems: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    category: v.string(), // e.g., "dairy", "meat", "vegetables", "pantry", etc.
    quantity: v.number(),
    unit: v.string(), // e.g., "pieces", "kg", "liters", "cups", etc.
    purchaseDate: v.number(), // timestamp
    expirationDate: v.optional(v.number()), // timestamp
    location: v.optional(v.string()), // e.g., "fridge", "freezer", "pantry"
    barcode: v.optional(v.string()),
    brand: v.optional(v.string()),
    notes: v.optional(v.string()),
    userId: v.string(), // Clerk user ID
    familyId: v.optional(v.string()), // For family sharing
    addedBy: v.optional(v.string()), // User who added the item
    groceryListItemId: v.optional(v.id("groceryListItems")), // Link to original grocery list item
    createdAt: v.number(), // timestamp
    updatedAt: v.number(), // timestamp
  })
    .index("by_user", ["userId"])
    .index("by_family", ["familyId"])
    .index("by_category", ["category"])
    .index("by_expiration", ["expirationDate"])
    .index("by_user_category", ["userId", "category"])
    .index("by_family_category", ["familyId", "category"])
    .index("by_barcode", ["barcode"]),

  // Family groups for sharing grocery lists and inventory
  families: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    ownerId: v.string(), // Clerk user ID of family owner
    inviteCode: v.string(), // Unique code for joining family
    settings: v.object({
      allowMemberAddItems: v.boolean(),
      allowMemberDeleteItems: v.boolean(),
      requireApprovalForPurchases: v.boolean(),
      autoShareNewLists: v.boolean(),
    }),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_invite_code", ["inviteCode"]),

  // Family members and their roles
  familyMembers: defineTable({
    familyId: v.id("families"),
    userId: v.string(), // Clerk user ID
    role: v.string(), // "owner", "admin", "member"
    permissions: v.object({
      canEditLists: v.boolean(),
      canAddItems: v.boolean(),
      canDeleteItems: v.boolean(),
      canInviteMembers: v.boolean(),
      canManageSettings: v.boolean(),
    }),
    joinedAt: v.number(),
    lastActive: v.number(),
  })
    .index("by_family", ["familyId"])
    .index("by_user", ["userId"])
    .index("by_family_user", ["familyId", "userId"]),

  // Grocery lists (separate from inventory)
  groceryLists: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    ownerId: v.string(), // Clerk user ID
    familyId: v.optional(v.string()), // For family sharing
    isShared: v.boolean(),
    status: v.string(), // "active", "completed", "archived"
    dueDate: v.optional(v.number()),
    estimatedBudget: v.optional(v.number()),
    actualCost: v.optional(v.number()),
    store: v.optional(v.string()),
    notes: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
    completedAt: v.optional(v.number()),
  })
    .index("by_owner", ["ownerId"])
    .index("by_family", ["familyId"])
    .index("by_status", ["status"])
    .index("by_family_status", ["familyId", "status"]),

  // Individual items in grocery lists
  groceryListItems: defineTable({
    listId: v.id("groceryLists"),
    name: v.string(),
    category: v.optional(v.string()),
    quantity: v.number(),
    unit: v.string(),
    priority: v.string(), // "low", "medium", "high", "urgent"
    estimatedPrice: v.optional(v.number()),
    actualPrice: v.optional(v.number()),
    brand: v.optional(v.string()),
    notes: v.optional(v.string()),
    barcode: v.optional(v.string()),
    isCompleted: v.boolean(),
    isPurchased: v.boolean(), // Marked as purchased
    addedBy: v.string(), // User who added the item
    completedBy: v.optional(v.string()), // User who marked as complete
    purchasedAt: v.optional(v.number()),
    sortOrder: v.number(), // For manual ordering
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_list", ["listId"])
    .index("by_list_status", ["listId", "isCompleted"])
    .index("by_list_priority", ["listId", "priority"])
    .index("by_user", ["addedBy"])
    .index("by_barcode", ["barcode"]),

  // Categories for organizing food items
  categories: defineTable({
    name: v.string(),
    color: v.optional(v.string()), // hex color for UI
    icon: v.optional(v.string()), // icon name or emoji
    userId: v.string(), // Clerk user ID for custom categories
    familyId: v.optional(v.string()), // For family-shared categories
    isDefault: v.boolean(), // system-wide vs user-created
    sortOrder: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_family", ["familyId"])
    .index("by_default", ["isDefault"]),

  // Common grocery items database for autocomplete
  commonGroceryItems: defineTable({
    name: v.string(),
    category: v.string(),
    commonBrands: v.array(v.string()),
    defaultUnit: v.string(),
    averagePrice: v.optional(v.number()),
    barcode: v.optional(v.string()),
    defaultExpiryDays: v.optional(v.number()), // Smart expiry defaults
    keywords: v.array(v.string()), // For search
    nutritionInfo: v.optional(
      v.object({
        calories: v.optional(v.number()),
        protein: v.optional(v.number()),
        carbs: v.optional(v.number()),
        fat: v.optional(v.number()),
      }),
    ),
    isGlobal: v.boolean(), // System-wide vs user-added
    addedBy: v.optional(v.string()),
    usageCount: v.number(), // Popularity tracking
    lastUsed: v.number(),
    createdAt: v.number(),
  })
    .index("by_category", ["category"])
    .index("by_name", ["name"])
    .index("by_barcode", ["barcode"])
    .index("by_popularity", ["usageCount"])
    .searchIndex("search_items", {
      searchField: "name",
      filterFields: ["category", "isGlobal"],
    }),

  // Recipes for recommendations
  recipes: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    cuisine: v.optional(v.string()),
    difficulty: v.string(), // "easy", "medium", "hard"
    cookTime: v.number(), // minutes
    prepTime: v.number(), // minutes
    servings: v.number(),
    instructions: v.array(v.string()),
    tags: v.array(v.string()),
    imageUrl: v.optional(v.string()),
    sourceUrl: v.optional(v.string()),
    nutritionInfo: v.optional(
      v.object({
        calories: v.number(),
        protein: v.number(),
        carbs: v.number(),
        fat: v.number(),
      }),
    ),
    rating: v.optional(v.number()),
    ratingCount: v.optional(v.number()),
    addedBy: v.optional(v.string()), // For user-added recipes
    isPublic: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_cuisine", ["cuisine"])
    .index("by_difficulty", ["difficulty"])
    .index("by_rating", ["rating"])
    .index("by_user", ["addedBy"])
    .index("by_cook_time", ["cookTime"])
    .searchIndex("search_recipes", {
      searchField: "name",
      filterFields: ["cuisine", "difficulty", "isPublic"],
    }),

  // Recipe ingredients
  recipeIngredients: defineTable({
    recipeId: v.id("recipes"),
    name: v.string(),
    quantity: v.number(),
    unit: v.string(),
    category: v.optional(v.string()),
    isOptional: v.boolean(),
    notes: v.optional(v.string()),
    sortOrder: v.number(),
  })
    .index("by_recipe", ["recipeId"])
    .index("by_name", ["name"])
    .index("by_category", ["category"]),

  // Consumption tracking for analytics
  consumptionLog: defineTable({
    foodItemId: v.id("foodItems"),
    quantityConsumed: v.number(),
    consumedAt: v.number(), // timestamp
    userId: v.string(), // Clerk user ID
    familyId: v.optional(v.string()),
    notes: v.optional(v.string()),
    wasteReason: v.optional(v.string()), // "expired", "spoiled", "disliked", etc.
  })
    .index("by_user", ["userId"])
    .index("by_family", ["familyId"])
    .index("by_food_item", ["foodItemId"])
    .index("by_date", ["consumedAt"]),

  // Family activity feed
  activityFeed: defineTable({
    familyId: v.string(),
    userId: v.string(), // User who performed the action
    action: v.string(), // "added_item", "completed_item", "created_list", etc.
    entityType: v.string(), // "grocery_list", "food_item", "recipe", etc.
    entityId: v.string(), // ID of the affected entity
    entityName: v.string(), // Name for display
    metadata: v.optional(
      v.object({
        previousValue: v.optional(v.string()),
        newValue: v.optional(v.string()),
        quantity: v.optional(v.number()),
        listName: v.optional(v.string()),
        actualPrice: v.optional(v.number()),
        actualCost: v.optional(v.number()),
      }),
    ),
    createdAt: v.number(),
  })
    .index("by_family", ["familyId"])
    .index("by_family_date", ["familyId", "createdAt"])
    .index("by_user", ["userId"]),

  // User preferences and settings
  userSettings: defineTable({
    userId: v.string(), // Clerk user ID
    expirationWarningDays: v.number(), // days before expiration to warn
    defaultLocation: v.optional(v.string()),
    preferredUnits: v.object({
      weight: v.string(), // "kg" or "lbs"
      volume: v.string(), // "liters" or "cups"
    }),
    notifications: v.object({
      expirationAlerts: v.boolean(),
      lowStockAlerts: v.boolean(),
      emailNotifications: v.boolean(),
      familyActivityAlerts: v.boolean(),
      recipeRecommendations: v.boolean(),
    }),
    privacy: v.object({
      shareConsumptionData: v.boolean(),
      shareRecipeRatings: v.boolean(),
      allowFamilyToSeeActivity: v.boolean(),
    }),
    preferences: v.object({
      theme: v.string(), // "light", "dark", "auto"
      defaultView: v.string(), // "grid", "list"
      autoAddToInventory: v.boolean(), // Auto-move purchased items
      enableVoiceInput: v.boolean(),
      enableBarcodeScan: v.boolean(),
    }),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  // Smart suggestions and learning
  userSuggestions: defineTable({
    userId: v.string(),
    type: v.string(), // "frequent_item", "seasonal_item", "recipe_based", etc.
    itemName: v.string(),
    category: v.optional(v.string()),
    confidence: v.number(), // 0-1 score
    frequency: v.number(), // How often user buys this
    lastPurchased: v.optional(v.number()),
    seasonality: v.optional(v.string()), // "spring", "summer", "fall", "winter"
    triggerItems: v.optional(v.array(v.string())), // Items that suggest this one
    metadata: v.optional(
      v.object({
        averageQuantity: v.optional(v.number()),
        preferredBrand: v.optional(v.string()),
        averageDaysBetween: v.optional(v.number()),
      }),
    ),
    isActive: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_type", ["userId", "type"])
    .index("by_confidence", ["confidence"]),
});
