"use client";

import { useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import Link from "next/link";

export default function Home() {
  const { user, isSignedIn } = useUser();

  // Fetch dashboard stats
  const dashboardStats = useQuery(
    api.analytics.getDashboardStats,
    user ? { userId: user.id } : "skip",
  );

  const expiringItems = useQuery(
    api.foodItems.getExpiringItems,
    user ? { userId: user.id, withinDays: 7 } : "skip",
  );

  // Helper function to format dates
  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString();
  };

  if (!isSignedIn) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="text-center py-16">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Welcome to Kitchenly
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Your smart food inventory management system. Track expiration dates,
            reduce food waste, and never run out of essentials again.
          </p>
          <div className="space-x-4">
            <button className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors">
              Get Started
            </button>
            <button className="border border-gray-300 text-gray-700 px-6 py-3 rounded-lg font-medium hover:bg-gray-50 transition-colors">
              Learn More
            </button>
          </div>
        </div>

        {/* Features Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 py-16">
          <div className="text-center">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">📱</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Smart Tracking
            </h3>
            <p className="text-gray-600">
              Track your food items with expiration dates, quantities, and
              locations
            </p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">⏰</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Expiration Alerts
            </h3>
            <p className="text-gray-600">
              Get notified before your food expires to reduce waste
            </p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">📊</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Analytics
            </h3>
            <p className="text-gray-600">
              Analyze your consumption patterns and optimize your shopping
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Welcome Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          Welcome back, {user?.firstName || "User"}!
        </h1>
        <p className="text-gray-600 mt-2">
          Here's an overview of your food inventory.
        </p>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">📦</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Total Items</p>
              <p className="text-2xl font-bold text-gray-900">
                {dashboardStats?.totalItems || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">⏰</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Expiring Soon</p>
              <p className="text-2xl font-bold text-orange-600">
                {dashboardStats?.expiringSoonCount || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">❌</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Expired</p>
              <p className="text-2xl font-bold text-red-600">
                {dashboardStats?.expiredCount || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">📉</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Low Stock</p>
              <p className="text-2xl font-bold text-yellow-600">
                {dashboardStats?.lowStockCount || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Link
          href="/add-item"
          className="bg-blue-600 text-white p-6 rounded-lg hover:bg-blue-700 transition-colors text-center"
        >
          <div className="text-3xl mb-2">➕</div>
          <h3 className="font-semibold mb-1">Add New Item</h3>
          <p className="text-blue-100 text-sm">
            Quickly add items to your inventory
          </p>
        </Link>

        <Link
          href="/inventory"
          className="bg-green-600 text-white p-6 rounded-lg hover:bg-green-700 transition-colors text-center"
        >
          <div className="text-3xl mb-2">📦</div>
          <h3 className="font-semibold mb-1">View Inventory</h3>
          <p className="text-green-100 text-sm">Browse and manage your items</p>
        </Link>

        <Link
          href="/analytics"
          className="bg-purple-600 text-white p-6 rounded-lg hover:bg-purple-700 transition-colors text-center"
        >
          <div className="text-3xl mb-2">📊</div>
          <h3 className="font-semibold mb-1">View Analytics</h3>
          <p className="text-purple-100 text-sm">Track consumption and waste</p>
        </Link>
      </div>

      {/* Recent Activity & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Expiring Items Alert */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">
              Items Expiring Soon
            </h3>
            <p className="text-sm text-gray-600">
              Items expiring within 7 days
            </p>
          </div>
          <div className="p-6">
            {expiringItems && expiringItems.length > 0 ? (
              <div className="space-y-3">
                {expiringItems.slice(0, 5).map((item) => (
                  <div
                    key={item._id}
                    className="flex items-center justify-between p-3 bg-orange-50 rounded-lg"
                  >
                    <div>
                      <p className="font-medium text-gray-900">{item.name}</p>
                      <p className="text-sm text-gray-600">
                        {item.quantity} {item.unit} • {item.category}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-orange-600">
                        {item.expirationDate
                          ? formatDate(item.expirationDate)
                          : "No date"}
                      </p>
                      <p className="text-xs text-gray-500">{item.location}</p>
                    </div>
                  </div>
                ))}
                {expiringItems.length > 5 && (
                  <Link
                    href="/inventory"
                    className="block text-center text-blue-600 hover:text-blue-800 text-sm font-medium mt-4"
                  >
                    View {expiringItems.length - 5} more →
                  </Link>
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <span className="text-4xl">✅</span>
                <p className="text-gray-600 mt-2">No items expiring soon!</p>
              </div>
            )}
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">
              Items by Category
            </h3>
            <p className="text-sm text-gray-600">Breakdown of your inventory</p>
          </div>
          <div className="p-6">
            {dashboardStats?.itemsByCategory &&
            Object.keys(dashboardStats.itemsByCategory).length > 0 ? (
              <div className="space-y-3">
                {Object.entries(dashboardStats.itemsByCategory)
                  .sort(([, a], [, b]) => b - a)
                  .slice(0, 6)
                  .map(([category, count]) => (
                    <div
                      key={category}
                      className="flex items-center justify-between"
                    >
                      <span className="text-gray-900">{category}</span>
                      <div className="flex items-center">
                        <div className="w-24 bg-gray-200 rounded-full h-2 mr-3">
                          <div
                            className="bg-blue-600 h-2 rounded-full"
                            style={{
                              width: `${(count / Math.max(...Object.values(dashboardStats.itemsByCategory))) * 100}%`,
                            }}
                          ></div>
                        </div>
                        <span className="text-sm font-medium text-gray-600 w-8 text-right">
                          {count}
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <span className="text-4xl">📦</span>
                <p className="text-gray-600 mt-2">
                  No items yet. Start adding some!
                </p>
                <Link
                  href="/add-item"
                  className="inline-block mt-3 text-blue-600 hover:text-blue-800 font-medium"
                >
                  Add your first item →
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
