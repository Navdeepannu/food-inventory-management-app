"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useUser } from "@clerk/nextjs";
import Link from "next/link";

export default function RecipesPage() {
  const { user } = useUser();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCuisine, setSelectedCuisine] = useState<string | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<string | null>(
    null,
  );

  const recipes = useQuery(
    api.recipes.getRecipes,
    user ? { userId: user.id } : "skip",
  );

  const createGroceryListFromRecipe = useMutation(
    api.groceryLists.createGroceryListFromRecipe,
  );

  // Filter recipes
  const filteredRecipes = useMemo(() => {
    if (!recipes) return [];

    return recipes.filter((recipe: any) => {
      const matchesSearch =
        recipe.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        recipe.description?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCuisine =
        !selectedCuisine || recipe.cuisine === selectedCuisine;
      const matchesDifficulty =
        !selectedDifficulty || recipe.difficulty === selectedDifficulty;

      return matchesSearch && matchesCuisine && matchesDifficulty;
    });
  }, [recipes, searchTerm, selectedCuisine, selectedDifficulty]);

  // Get unique cuisines and difficulties
  const cuisines = useMemo(() => {
    if (!recipes) return [];
    return Array.from(
      new Set(recipes.map((recipe: any) => recipe.cuisine).filter(Boolean)),
    );
  }, [recipes]);

  const difficulties = useMemo(() => {
    if (!recipes) return [];
    return Array.from(
      new Set(recipes.map((recipe: any) => recipe.difficulty).filter(Boolean)),
    );
  }, [recipes]);

  const handleCreateGroceryList = async (
    recipeId: string,
    recipeName: string,
  ) => {
    if (!user) return;

    try {
      const listId = await createGroceryListFromRecipe({
        recipeId: recipeId as any,
        listName: `Shopping for ${recipeName}`,
        createdBy: user.id,
      });

      // Navigate to the new grocery list
      window.location.href = `/grocery-lists/${listId}`;
    } catch (error) {
      console.error("Failed to create grocery list from recipe:", error);
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Please sign in to view recipes.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Recipe Collection</h1>
          <p className="text-gray-600">
            Find recipes and create grocery lists from ingredients
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/recipes/add">
            <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
              + Add Recipe
            </button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center gap-3">
            <div className="text-orange-500 text-2xl">🍳</div>
            <div>
              <p className="text-2xl font-bold">{recipes?.length || 0}</p>
              <p className="text-sm text-gray-600">Total Recipes</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center gap-3">
            <div className="text-green-500 text-2xl">🌍</div>
            <div>
              <p className="text-2xl font-bold">{cuisines.length}</p>
              <p className="text-sm text-gray-600">Cuisines</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center gap-3">
            <div className="text-purple-500 text-2xl">⭐</div>
            <div>
              <p className="text-2xl font-bold">{difficulties.length}</p>
              <p className="text-sm text-gray-600">Difficulty Levels</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search recipes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setSelectedCuisine(null)}
              className={`px-3 py-2 rounded-md text-sm ${
                selectedCuisine === null
                  ? "bg-blue-600 text-white"
                  : "border border-gray-300 text-gray-700 hover:bg-gray-50"
              }`}
            >
              All Cuisines
            </button>

            {cuisines.map((cuisine) => (
              <button
                key={String(cuisine)}
                onClick={() => setSelectedCuisine(String(cuisine))}
                className={`px-3 py-2 rounded-md text-sm ${
                  selectedCuisine === cuisine
                    ? "bg-blue-600 text-white"
                    : "border border-gray-300 text-gray-700 hover:bg-gray-50"
                }`}
              >
                {String(cuisine)}
              </button>
            ))}

            {difficulties.length > 0 && (
              <>
                <div className="border-l border-gray-300 mx-2"></div>
                <button
                  onClick={() => setSelectedDifficulty(null)}
                  className={`px-3 py-2 rounded-md text-sm ${
                    selectedDifficulty === null
                      ? "bg-green-600 text-white"
                      : "border border-gray-300 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  All Levels
                </button>

                {difficulties.map((difficulty) => (
                  <button
                    key={String(difficulty)}
                    onClick={() => setSelectedDifficulty(String(difficulty))}
                    className={`px-3 py-2 rounded-md text-sm ${
                      selectedDifficulty === difficulty
                        ? "bg-green-600 text-white"
                        : "border border-gray-300 text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {String(difficulty)}
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Recipes Grid */}
      {filteredRecipes.length === 0 ? (
        <div className="bg-white p-8 rounded-lg shadow text-center">
          <div className="text-6xl mb-4">🍳</div>
          <h3 className="text-lg font-semibold mb-2">No recipes found</h3>
          <p className="text-gray-600 mb-4">
            {recipes?.length === 0
              ? "Start by adding your favorite recipes to get cooking recommendations."
              : "Try adjusting your search or filters."}
          </p>
          <Link href="/recipes/add">
            <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
              + Add Your First Recipe
            </button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRecipes.map((recipe: any) => (
            <div
              key={recipe._id}
              className="bg-white rounded-lg shadow hover:shadow-md transition-shadow"
            >
              <div className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold">{recipe.name}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      {recipe.cuisine && (
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">
                          {recipe.cuisine}
                        </span>
                      )}
                      {recipe.difficulty && (
                        <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded">
                          {recipe.difficulty}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {recipe.description && (
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                    {recipe.description}
                  </p>
                )}

                <div className="space-y-2 text-sm text-gray-600">
                  {recipe.cookingTime && (
                    <div className="flex items-center gap-2">
                      <span>⏱️</span>
                      <span>{recipe.cookingTime} minutes</span>
                    </div>
                  )}

                  {recipe.servings && (
                    <div className="flex items-center gap-2">
                      <span>👥</span>
                      <span>Serves {recipe.servings}</span>
                    </div>
                  )}

                  {recipe.ingredients && (
                    <div className="flex items-center gap-2">
                      <span>🥘</span>
                      <span>{recipe.ingredients.length} ingredients</span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2 mt-4">
                  <Link href={`/recipes/${recipe._id}`} className="flex-1">
                    <button className="w-full px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-50 text-sm">
                      View Recipe
                    </button>
                  </Link>
                  <button
                    onClick={() =>
                      handleCreateGroceryList(recipe._id, recipe.name)
                    }
                    className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                  >
                    🛒 Shop
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
