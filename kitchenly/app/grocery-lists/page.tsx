"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useUser } from "@clerk/nextjs";
import {
  Plus,
  Search,
  ShoppingCart,
  Users,
  Clock,
  MoreVertical,
} from "lucide-react";
import Link from "next/link";
import SwipeableCard from "@/components/SwipeableCard";
import PullToRefresh from "@/components/PullToRefresh";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { GroceryListGridSkeleton } from "@/components/ui/loading";

export default function GroceryListsPage() {
  const { user } = useUser();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [selectedFamilyId, setSelectedFamilyId] = useState<string>("");

  // Get user's grocery lists (owned + family shared)
  const groceryLists = useQuery(
    api.groceryLists.getAllAccessibleGroceryLists,
    user ? { userId: user.id } : "skip",
  );

  // Get user's families for sharing options
  const families = useQuery(
    api.families.getUserFamilies,
    user ? { userId: user.id } : "skip",
  );

  const createGroceryList = useMutation(api.groceryLists.createGroceryList);
  const deleteGroceryList = useMutation(api.groceryLists.deleteGroceryList);

  const handleRefresh = async () => {
    // Refresh data by invalidating queries
    await new Promise((resolve) => setTimeout(resolve, 1000));
  };

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newListName.trim()) return;

    try {
      await createGroceryList({
        name: newListName,
        ownerId: user.id,
        familyId: selectedFamilyId || undefined,
        description: "",
      });
      setNewListName("");
      setSelectedFamilyId("");
      setShowCreateForm(false);
    } catch (error) {
      console.error("Failed to create grocery list:", error);
    }
  };

  const handleDeleteList = async (listId: string) => {
    if (!user) return;
    try {
      await deleteGroceryList({ listId: listId as any, userId: user.id });
    } catch (error) {
      console.error("Failed to delete grocery list:", error);
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] p-6">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <ShoppingCart className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <CardTitle className="text-xl">Welcome to Grocery Lists</CardTitle>
            <CardDescription>
              Please sign in to view and manage your grocery lists
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <PullToRefresh onRefreshAction={handleRefresh}>
      <div className="space-y-6 p-4 sm:p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Grocery Lists
            </h1>
            <p className="text-muted-foreground text-sm sm:text-base">
              Manage your shopping lists with smart suggestions and family
              sharing
            </p>
          </div>
          <Button
            onClick={() => setShowCreateForm(true)}
            size="lg"
            className="w-full sm:w-auto shadow-sm"
          >
            <Plus className="w-4 h-4" />
            New List
          </Button>
        </div>

        {/* Create List Form */}
        {showCreateForm && (
          <Card className="shadow-lg border-0 bg-gradient-to-br from-background to-muted/20">
            <CardHeader>
              <CardTitle className="text-xl">Create New Grocery List</CardTitle>
              <CardDescription>
                Add a new list to organize your shopping and share with family
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateList} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="listName" className="text-sm font-medium">
                    List Name
                  </Label>
                  <Input
                    id="listName"
                    type="text"
                    value={newListName}
                    onChange={(e) => setNewListName(e.target.value)}
                    placeholder="e.g., Weekly Groceries, Party Supplies..."
                    className="transition-all duration-200 focus:scale-[1.02] focus:shadow-md"
                    autoFocus
                  />
                </div>

                {/* Family Sharing Option */}
                {families && families.length > 0 && (
                  <div className="space-y-2">
                    <Label
                      htmlFor="familySelect"
                      className="text-sm font-medium"
                    >
                      Share with Family
                      <span className="text-muted-foreground font-normal ml-1">
                        (Optional)
                      </span>
                    </Label>
                    <Select
                      value={selectedFamilyId}
                      onValueChange={setSelectedFamilyId}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Personal list (not shared)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">
                          Personal list (not shared)
                        </SelectItem>
                        {families.map((family: any) => (
                          <SelectItem key={family._id} value={family._id}>
                            <div className="flex items-center gap-2">
                              <Users className="w-4 h-4" />
                              {family.name}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <Button
                    type="submit"
                    className="flex-1 sm:flex-none shadow-sm"
                    disabled={!newListName.trim()}
                  >
                    Create List
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowCreateForm(false)}
                    className="flex-1 sm:flex-none"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Grocery Lists Grid */}
        {groceryLists === undefined ? (
          <GroceryListGridSkeleton />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {groceryLists?.map((list: any) => (
              <SwipeableCard
                key={list._id}
                leftAction={
                  <span className="text-green-600 font-medium">✓ Complete</span>
                }
                rightAction={
                  <span className="text-destructive font-medium">
                    🗑️ Delete
                  </span>
                }
                onSwipeLeft={() => console.log("Complete list:", list._id)}
                onSwipeRight={() => handleDeleteList(list._id)}
                className="group hover:shadow-lg transition-all duration-300 hover:-translate-y-1 animate-fade-in"
              >
                <GroceryListCard list={list} />
              </SwipeableCard>
            ))}

            {/* Empty State */}
            {groceryLists?.length === 0 && (
              <div className="col-span-full animate-slide-up">
                <Card className="text-center py-12 border-dashed border-2 bg-muted/20 hover:bg-muted/30 transition-colors duration-200">
                  <CardContent className="space-y-4">
                    <div className="w-16 h-16 mx-auto bg-gradient-to-br from-primary/20 to-primary/10 rounded-full flex items-center justify-center">
                      <ShoppingCart className="w-8 h-8 text-primary" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-lg font-semibold">
                        No grocery lists yet
                      </h3>
                      <p className="text-muted-foreground max-w-sm mx-auto">
                        Create your first grocery list to start organizing your
                        shopping and share with family
                      </p>
                    </div>
                    <Button
                      onClick={() => setShowCreateForm(true)}
                      size="lg"
                      className="mt-4 shadow-sm"
                    >
                      <Plus className="w-4 h-4" />
                      Create Your First List
                    </Button>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        )}
      </div>
    </PullToRefresh>
  );
}

interface GroceryListCardProps {
  list: {
    _id: string;
    name: string;
    description?: string;
    status: string;
    familyId?: string;
    isShared?: boolean;
    totalItems?: number;
    completedItems?: number;
    estimatedTotal?: number;
    createdAt: number;
  };
}

function GroceryListCard({ list }: GroceryListCardProps) {
  const progress =
    list.totalItems && list.totalItems > 0
      ? ((list.completedItems || 0) / list.totalItems) * 100
      : 0;

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "completed":
        return "default" as const;
      case "active":
        return "secondary" as const;
      default:
        return "outline" as const;
    }
  };

  return (
    <Link href={`/grocery-lists/${list._id}`} className="block">
      <Card className="h-full border-0 bg-gradient-to-br from-background to-muted/30 hover:shadow-md transition-all duration-200 hover:scale-[1.02]">
        <CardHeader className="pb-3">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0 space-y-1">
              <CardTitle className="text-lg truncate group-hover:text-primary transition-colors">
                {list.name}
              </CardTitle>
              {list.description && (
                <CardDescription className="line-clamp-2 text-xs">
                  {list.description}
                </CardDescription>
              )}
            </div>
            <div className="flex items-center gap-2 ml-3 flex-shrink-0">
              {list.familyId && (
                <Badge variant="secondary" className="text-xs font-medium">
                  <Users className="w-3 h-3 mr-1" />
                  Family
                </Badge>
              )}
              <Badge
                variant={getStatusVariant(list.status)}
                className="text-xs"
              >
                {list.status}
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Progress Bar */}
          {list.totalItems && list.totalItems > 0 && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {list.completedItems || 0} of {list.totalItems} items
                </span>
                <span className="font-medium">{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-2 bg-muted" />
            </div>
          )}

          {/* Stats */}
          <div className="flex justify-between items-center text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              <span>{new Date(list.createdAt).toLocaleDateString()}</span>
            </div>
            {list.estimatedTotal && (
              <span className="font-medium text-foreground">
                ${list.estimatedTotal.toFixed(2)}
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
