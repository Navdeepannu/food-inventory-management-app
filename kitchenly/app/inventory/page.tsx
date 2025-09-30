"use client";

import { api } from "@/convex/_generated/api";
import { useQuery } from "convex/react";
import { useUser } from "@clerk/nextjs";
import { useState, useMemo } from "react";
import Link from "next/link";

export default function InventoryPage() {
  const { user } = useUser();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showExpiringSoon, setShowExpiringSoon] = useState(false);

  const foodItems = useQuery(
    api.foodItems.getAllAccessibleFoodItems,
    user ? { userId: user.id } : "skip",
  );

  // Filter and sort items
  const filteredItems = useMemo(() => {
    if (!foodItems) return [];

    let filtered = foodItems.filter((item: any) => {
      const matchesSearch = item.name
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      const matchesCategory =
        !selectedCategory || item.category === selectedCategory;

      if (showExpiringSoon && item.expirationDate) {
        const daysUntilExpiry =
          (item.expirationDate - Date.now()) / (1000 * 60 * 60 * 24);
        return matchesSearch && matchesCategory && daysUntilExpiry <= 7;
      }

      return matchesSearch && matchesCategory;
    });

    // Sort by expiration date (closest first)
    return filtered.sort((a: any, b: any) => {
      if (!a.expirationDate && !b.expirationDate) return 0;
      if (!a.expirationDate) return 1;
      if (!b.expirationDate) return -1;
      return a.expirationDate - b.expirationDate;
    });
  }, [foodItems, searchTerm, selectedCategory, showExpiringSoon]);

  // Get unique categories
  const categories = useMemo(() => {
    if (!foodItems) return [];
    return Array.from(new Set(foodItems.map((item: any) => item.category)));
  }, [foodItems]);

  // Get items expiring soon count
  const expiringSoonCount = useMemo(() => {
    if (!foodItems) return 0;
    return foodItems.filter((item: any) => {
      if (!item.expirationDate) return false;
      const daysUntilExpiry =
        (item.expirationDate - Date.now()) / (1000 * 60 * 60 * 24);
      return daysUntilExpiry <= 7 && daysUntilExpiry > 0;
    }).length;
  }, [foodItems]);

  const getExpiryStatus = (expirationDate?: number) => {
    if (!expirationDate)
      return { status: "none", color: "bg-gray-500", text: "No expiry" };

    const daysUntilExpiry =
      (expirationDate - Date.now()) / (1000 * 60 * 60 * 24);

    if (daysUntilExpiry < 0) {
      return { status: "expired", color: "bg-red-500", text: "Expired" };
    } else if (daysUntilExpiry <= 3) {
      return { status: "urgent", color: "bg-red-400", text: "Expires soon" };
    } else if (daysUntilExpiry <= 7) {
      return { status: "warning", color: "bg-yellow-500", text: "Use soon" };
    } else {
      return { status: "fresh", color: "bg-green-500", text: "Fresh" };
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Please sign in to view your inventory.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Food Inventory</h1>
          <p className="text-gray-600">
            Track your food items and their expiration dates (including family
            shared items)
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/grocery-lists">
            <button className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50">
              🛒 Shop for Items
            </button>
          </Link>
          <Link href="/inventory/add">
            <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
              + Add Item
            </button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center gap-3">
            <div className="text-blue-500 text-2xl">📦</div>
            <div>
              <p className="text-2xl font-bold">{foodItems?.length || 0}</p>
              <p className="text-sm text-gray-600">Total Items</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center gap-3">
            <div className="text-yellow-500 text-2xl">⚠️</div>
            <div>
              <p className="text-2xl font-bold">{expiringSoonCount}</p>
              <p className="text-sm text-gray-600">Expiring Soon</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center gap-3">
            <div className="text-green-500 text-2xl">🏷️</div>
            <div>
              <p className="text-2xl font-bold">{categories.length}</p>
              <p className="text-sm text-gray-600">Categories</p>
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
              placeholder="Search items..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setShowExpiringSoon(!showExpiringSoon)}
              className={`px-3 py-2 rounded-md text-sm ${
                showExpiringSoon
                  ? "bg-blue-600 text-white"
                  : "border border-gray-300 text-gray-700 hover:bg-gray-50"
              }`}
            >
              ⚠️ Expiring Soon
            </button>

            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-3 py-2 rounded-md text-sm ${
                selectedCategory === null
                  ? "bg-blue-600 text-white"
                  : "border border-gray-300 text-gray-700 hover:bg-gray-50"
              }`}
            >
              All Categories
            </button>

            {categories.map((category) => (
              <button
                key={String(category)}
                onClick={() => setSelectedCategory(String(category))}
                className={`px-3 py-2 rounded-md text-sm ${
                  selectedCategory === category
                    ? "bg-blue-600 text-white"
                    : "border border-gray-300 text-gray-700 hover:bg-gray-50"
                }`}
              >
                {String(category)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Items Grid */}
      {filteredItems.length === 0 ? (
        <div className="bg-white p-8 rounded-lg shadow text-center">
          <div className="text-6xl mb-4">📦</div>
          <h3 className="text-lg font-semibold mb-2">No items found</h3>
          <p className="text-gray-600 mb-4">
            {foodItems?.length === 0
              ? "Start by adding items to your inventory or purchasing items from grocery lists."
              : "Try adjusting your search or filters."}
          </p>
          <div className="flex gap-2 justify-center">
            <Link href="/grocery-lists">
              <button className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50">
                🛒 Create Grocery List
              </button>
            </Link>
            <Link href="/inventory/add">
              <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                + Add Manually
              </button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item: any) => {
            const expiryStatus = getExpiryStatus(item.expirationDate);

            return (
              <div
                key={item._id}
                className="bg-white rounded-lg shadow hover:shadow-md transition-shadow"
              >
                <div className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold">{item.name}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                          {item.category}
                        </span>
                        <span
                          className={`px-2 py-1 text-white text-xs rounded ${expiryStatus.color}`}
                        >
                          {expiryStatus.text}
                        </span>
                        {item.familyId && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">
                            👨‍👩‍👧‍👦 Family
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 text-sm text-gray-600">
                    <div className="flex items-center gap-2">
                      <span>📦</span>
                      <span>
                        {item.quantity} {item.unit}
                      </span>
                    </div>

                    {item.location && (
                      <div className="flex items-center gap-2">
                        <span>📍</span>
                        <span>{item.location}</span>
                      </div>
                    )}

                    {item.expirationDate && (
                      <div className="flex items-center gap-2">
                        <span>📅</span>
                        <span>
                          Expires:{" "}
                          {new Date(item.expirationDate).toLocaleDateString()}
                        </span>
                      </div>
                    )}

                    {item.groceryListItemId && (
                      <div className="flex items-center gap-2 text-blue-600">
                        <span>🛒</span>
                        <span>From grocery list</span>
                      </div>
                    )}

                    {item.notes && <p className="italic">{item.notes}</p>}
                  </div>

                  <div className="mt-4">
                    <Link href={`/inventory/${item._id}`}>
                      <button className="w-full px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50">
                        View Details
                      </button>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
