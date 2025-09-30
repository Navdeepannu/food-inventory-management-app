import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// Get all recipes for a user
export const getRecipes = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const recipes = await ctx.db
      .query("recipes")
      .withIndex("by_user", (q) => q.eq("addedBy", args.userId))
      .order("desc")
      .collect();

    // Get ingredients for each recipe
    const recipesWithIngredients = await Promise.all(
      recipes.map(async (recipe) => {
        const ingredients = await ctx.db
          .query("recipeIngredients")
          .withIndex("by_recipe", (q) => q.eq("recipeId", recipe._id))
          .order("asc")
          .collect();

        return { ...recipe, ingredients };
      }),
    );

    return recipesWithIngredients;
  },
});

// Get recipe by ID with ingredients
export const getRecipeById = query({
  args: { recipeId: v.id("recipes") },
  handler: async (ctx, args) => {
    const recipe = await ctx.db.get(args.recipeId);
    if (!recipe) return null;

    const ingredients = await ctx.db
      .query("recipeIngredients")
      .withIndex("by_recipe", (q) => q.eq("recipeId", args.recipeId))
      .order("asc")
      .collect();

    return { ...recipe, ingredients };
  },
});

// Create new recipe
export const createRecipe = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    cuisine: v.optional(v.string()),
    difficulty: v.string(),
    cookTime: v.number(),
    prepTime: v.number(),
    servings: v.number(),
    ingredients: v.array(
      v.object({
        name: v.string(),
        quantity: v.number(),
        unit: v.string(),
        category: v.optional(v.string()),
        isOptional: v.optional(v.boolean()),
        notes: v.optional(v.string()),
      }),
    ),
    instructions: v.array(v.string()),
    tags: v.optional(v.array(v.string())),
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
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    const recipeId = await ctx.db.insert("recipes", {
      name: args.name,
      description: args.description,
      cuisine: args.cuisine,
      difficulty: args.difficulty,
      cookTime: args.cookTime,
      prepTime: args.prepTime,
      servings: args.servings,
      instructions: args.instructions,
      tags: args.tags || [],
      imageUrl: args.imageUrl,
      sourceUrl: args.sourceUrl,
      nutritionInfo: args.nutritionInfo,
      addedBy: args.userId,
      isPublic: false,
      rating: undefined,
      ratingCount: undefined,
      createdAt: now,
      updatedAt: now,
    });

    // Add ingredients
    for (let i = 0; i < args.ingredients.length; i++) {
      const ingredient = args.ingredients[i];
      await ctx.db.insert("recipeIngredients", {
        recipeId,
        name: ingredient.name,
        quantity: ingredient.quantity,
        unit: ingredient.unit,
        category: ingredient.category,
        isOptional: ingredient.isOptional || false,
        notes: ingredient.notes,
        sortOrder: i,
      });
    }

    return recipeId;
  },
});

// Search recipes
export const searchRecipes = query({
  args: {
    userId: v.string(),
    searchTerm: v.string(),
    cuisine: v.optional(v.string()),
    difficulty: v.optional(v.string()),
    maxCookTime: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    let recipes = await ctx.db
      .query("recipes")
      .withIndex("by_user", (q) => q.eq("addedBy", args.userId))
      .collect();

    // Apply filters
    if (args.searchTerm) {
      const searchLower = args.searchTerm.toLowerCase();
      recipes = recipes.filter(
        (recipe) =>
          recipe.name.toLowerCase().includes(searchLower) ||
          recipe.description?.toLowerCase().includes(searchLower) ||
          recipe.tags?.some((tag) => tag.toLowerCase().includes(searchLower)),
      );
    }

    if (args.cuisine) {
      recipes = recipes.filter((recipe) => recipe.cuisine === args.cuisine);
    }

    if (args.difficulty) {
      recipes = recipes.filter(
        (recipe) => recipe.difficulty === args.difficulty,
      );
    }

    if (args.maxCookTime) {
      recipes = recipes.filter(
        (recipe) => recipe.cookTime <= args.maxCookTime!,
      );
    }

    // Get ingredients for each recipe
    const recipesWithIngredients = await Promise.all(
      recipes.map(async (recipe) => {
        const ingredients = await ctx.db
          .query("recipeIngredients")
          .withIndex("by_recipe", (q) => q.eq("recipeId", recipe._id))
          .order("asc")
          .collect();

        return { ...recipe, ingredients };
      }),
    );

    return recipesWithIngredients;
  },
});

// Get recipes that can be made with current inventory
export const getRecipesWithAvailableIngredients = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const recipes = await ctx.db
      .query("recipes")
      .withIndex("by_user", (q) => q.eq("addedBy", args.userId))
      .collect();

    const inventory = await ctx.db
      .query("foodItems")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    const inventoryItems = new Set(
      inventory.map((item) => item.name.toLowerCase()),
    );

    // Calculate how many ingredients are available for each recipe
    const recipesWithAvailability = await Promise.all(
      recipes.map(async (recipe) => {
        const ingredients = await ctx.db
          .query("recipeIngredients")
          .withIndex("by_recipe", (q) => q.eq("recipeId", recipe._id))
          .collect();

        const availableIngredients = ingredients.filter(
          (ingredient) =>
            ingredient.isOptional ||
            inventoryItems.has(ingredient.name.toLowerCase()),
        ).length;

        const requiredIngredients = ingredients.filter(
          (ingredient) => !ingredient.isOptional,
        ).length;
        const totalIngredients = ingredients.length;

        const availabilityPercentage =
          requiredIngredients > 0
            ? (availableIngredients / requiredIngredients) * 100
            : 100;

        return {
          ...recipe,
          ingredients,
          availableIngredients,
          totalIngredients,
          requiredIngredients,
          availabilityPercentage,
          canMake: availabilityPercentage >= 100,
        };
      }),
    );

    // Sort by availability percentage (highest first)
    return recipesWithAvailability.sort(
      (a, b) => b.availabilityPercentage - a.availabilityPercentage,
    );
  },
});
