"use client";

import { useState, useRef, useEffect } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useUser } from "@clerk/nextjs";
import { useParams, useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Mic,
  Check,
  X,
  ArrowLeft,
  ShoppingCart,
  Trash2,
  Edit2,
} from "lucide-react";

export default function GroceryListDetailPage() {
  const { user } = useUser();
  const params = useParams();
  const router = useRouter();
  const listId = params.id as string;

  const [showAddForm, setShowAddForm] = useState(false);
  const [newItemName, setNewItemName] = useState("");
  const [newItemQuantity, setNewItemQuantity] = useState(1);
  const [newItemUnit, setNewItemUnit] = useState("pieces");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [isListening, setIsListening] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  // Get grocery list with items
  const groceryListWithItems = useQuery(
    api.groceryLists.getGroceryListWithItems,
    listId ? { listId: listId as any } : "skip",
  );

  // Get suggestions as user types
  const itemSuggestions = useQuery(
    api.groceryLists.getGroceryItemSuggestions,
    user && newItemName.length > 1
      ? { userId: user.id, searchTerm: newItemName }
      : "skip",
  );

  const addGroceryListItem = useMutation(api.groceryLists.addGroceryListItem);
  const markItemAsPurchased = useMutation(api.groceryLists.markItemAsPurchased);

  // Update suggestions when API returns data
  useEffect(() => {
    if (itemSuggestions) {
      const allSuggestions = [
        ...itemSuggestions.userSuggestions,
        ...itemSuggestions.commonItems,
      ];
      setSuggestions(allSuggestions);
    }
  }, [itemSuggestions]);

  // Voice input functionality
  const startVoiceInput = () => {
    if ("webkitSpeechRecognition" in window) {
      const recognition = new (window as any).webkitSpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = "en-US";

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setNewItemName(transcript);
        setIsListening(false);
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newItemName.trim()) return;

    try {
      await addGroceryListItem({
        listId: listId as any,
        name: newItemName,
        quantity: newItemQuantity,
        unit: newItemUnit,
        addedBy: user.id,
      });

      // Reset form
      setNewItemName("");
      setNewItemQuantity(1);
      setNewItemUnit("pieces");
      setShowAddForm(false);
      setSuggestions([]);
    } catch (error) {
      console.error("Failed to add item:", error);
    }
  };

  const handleSuggestionClick = (suggestion: any) => {
    setNewItemName(suggestion.itemName || suggestion.name);
    setNewItemUnit(suggestion.unit || "pieces");
    setSuggestions([]);
    inputRef.current?.focus();
  };

  // Clear suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setSuggestions([]);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setNewItemName(value);

    // Clear suggestions if input is empty
    if (!value.trim()) {
      setSuggestions([]);
    }
  };

  const handleMarkAsPurchased = async (
    itemId: string,
    moveToInventory = true,
  ) => {
    if (!user) return;

    try {
      await markItemAsPurchased({
        itemId: itemId as any,
        purchasedBy: user.id,
        moveToInventory,
        location: "Pantry", // Default location
      });
    } catch (error) {
      console.error("Failed to mark item as purchased:", error);
    }
  };

  if (!groceryListWithItems) {
    return (
      <div className="p-6 text-center">
        <div className="animate-spin w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
        <p>Loading grocery list...</p>
      </div>
    );
  }

  const { items = [], ...list } = groceryListWithItems;
  const completedItems = items.filter((item) => item.isPurchased);
  const pendingItems = items.filter((item) => !item.isPurchased);

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() => router.back()}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft size={24} />
        </button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-gray-900">{list.name}</h1>
          <p className="text-gray-600">
            {pendingItems.length} items remaining • {completedItems.length}{" "}
            completed
          </p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors"
        >
          <Plus size={20} />
          Add Item
        </button>
      </div>

      {/* Quick Add Form */}
      {showAddForm && (
        <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-4">Add Item</h3>
          <form onSubmit={handleAddItem}>
            <div className="relative mb-4">
              <input
                ref={inputRef}
                type="text"
                value={newItemName}
                onChange={handleInputChange}
                onBlur={() => {
                  // Clear suggestions after a short delay to allow clicking on suggestions
                  setTimeout(() => setSuggestions([]), 150);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setSuggestions([]);
                  }
                }}
                placeholder="Type an item name..."
                className="w-full border border-gray-300 rounded-lg px-3 py-3 pr-20 focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
              <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex gap-2">
                <button
                  type="button"
                  onClick={startVoiceInput}
                  className={`p-2 rounded-lg transition-colors ${
                    isListening
                      ? "bg-red-100 text-red-600"
                      : "hover:bg-gray-100 text-gray-600"
                  }`}
                >
                  <Mic size={16} />
                </button>
              </div>

              {/* Suggestions Dropdown */}
              {suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-lg mt-1 shadow-lg z-50 max-h-48 overflow-y-auto">
                  <div className="flex items-center justify-between px-4 py-2 border-b border-gray-100 bg-gray-50">
                    <span className="text-sm text-gray-600 font-medium">
                      Suggestions
                    </span>
                    <button
                      type="button"
                      onClick={() => setSuggestions([])}
                      className="text-gray-400 hover:text-gray-600 p-1"
                    >
                      <X size={14} />
                    </button>
                  </div>
                  {suggestions.slice(0, 5).map((suggestion, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0"
                    >
                      <div className="font-medium">
                        {suggestion.itemName || suggestion.name}
                      </div>
                      {suggestion.category && (
                        <div className="text-sm text-gray-500">
                          {suggestion.category}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-3 mb-4">
              <input
                type="number"
                value={newItemQuantity}
                onChange={(e) => setNewItemQuantity(Number(e.target.value))}
                min="1"
                className="w-20 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <select
                value={newItemUnit}
                onChange={(e) => setNewItemUnit(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="pieces">pieces</option>
                <option value="lbs">lbs</option>
                <option value="kg">kg</option>
                <option value="oz">oz</option>
                <option value="grams">grams</option>
                <option value="liters">liters</option>
                <option value="cups">cups</option>
                <option value="bottles">bottles</option>
                <option value="cans">cans</option>
                <option value="boxes">boxes</option>
              </select>
              <button
                type="submit"
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setNewItemName("");
                  setSuggestions([]);
                }}
                className="bg-gray-500 text-white px-6 py-2 rounded-lg hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Pending Items */}
      {pendingItems.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Shopping List
          </h2>
          <div className="space-y-2">
            {pendingItems.map((item) => (
              <GroceryItem
                key={item._id}
                item={item}
                onMarkAsPurchased={handleMarkAsPurchased}
                onDelete={() => {}} // TODO: Implement delete functionality
              />
            ))}
          </div>
        </div>
      )}

      {/* Completed Items */}
      {completedItems.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Purchased Items
          </h2>
          <div className="space-y-2 opacity-60">
            {completedItems.map((item) => (
              <GroceryItem
                key={item._id}
                item={item}
                onMarkAsPurchased={handleMarkAsPurchased}
                onDelete={() => {}} // TODO: Implement delete functionality
                isCompleted
              />
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {items.length === 0 && (
        <div className="text-center py-12">
          <ShoppingCart size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Your list is empty
          </h3>
          <p className="text-gray-600 mb-6">Add some items to get started</p>
          <button
            onClick={() => setShowAddForm(true)}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Add Your First Item
          </button>
        </div>
      )}
    </div>
  );
}

interface GroceryItemProps {
  item: any;
  onMarkAsPurchased: (id: string, moveToInventory?: boolean) => void;
  onDelete: (id: string) => void;
  isCompleted?: boolean;
}

function GroceryItem({
  item,
  onMarkAsPurchased,
  onDelete,
  isCompleted,
}: GroceryItemProps) {
  const [showOptions, setShowOptions] = useState(false);

  const handlePurchased = (moveToInventory: boolean) => {
    onMarkAsPurchased(item._id, moveToInventory);
    setShowOptions(false);
  };

  return (
    <div
      className={`bg-white border border-gray-200 rounded-lg p-4 ${
        isCompleted ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-center gap-4">
        <button
          onClick={() => (isCompleted ? {} : setShowOptions(!showOptions))}
          className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
            isCompleted
              ? "bg-green-500 border-green-500 text-white"
              : "border-gray-300 hover:border-green-500"
          }`}
        >
          {isCompleted && <Check size={16} />}
        </button>

        <div className="flex-1">
          <div className={`font-medium ${isCompleted ? "line-through" : ""}`}>
            {item.name}
          </div>
          <div className="text-sm text-gray-500">
            {item.quantity} {item.unit}
            {item.category && ` • ${item.category}`}
          </div>
        </div>

        <button
          onClick={() => onDelete(item._id)}
          className="p-2 text-gray-400 hover:text-red-500 transition-colors"
        >
          <Trash2 size={16} />
        </button>
      </div>

      {/* Purchase Options */}
      {showOptions && !isCompleted && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <p className="text-sm text-gray-600 mb-3">Mark as purchased:</p>
          <div className="flex gap-2">
            <button
              onClick={() => handlePurchased(true)}
              className="flex-1 bg-blue-600 text-white px-3 py-2 rounded-md text-sm hover:bg-blue-700 transition-colors"
            >
              📦 Add to Inventory
            </button>
            <button
              onClick={() => handlePurchased(false)}
              className="flex-1 bg-gray-500 text-white px-3 py-2 rounded-md text-sm hover:bg-gray-600 transition-colors"
            >
              ✓ Just Mark Done
            </button>
          </div>
        </div>
      )}

      {/* Show if item was moved to inventory */}
      {isCompleted && item.groceryListItemId && (
        <div className="mt-2 pt-2 border-t border-gray-200">
          <div className="flex items-center gap-2 text-sm text-blue-600">
            <span>📦</span>
            <span>Added to inventory</span>
          </div>
        </div>
      )}
    </div>
  );
}
