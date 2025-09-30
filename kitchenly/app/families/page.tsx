"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import {
  Plus,
  Users,
  Settings,
  UserPlus,
  Copy,
  Check,
  Crown,
  Shield,
  User as UserIcon,
  ShoppingCart,
  Package,
} from "lucide-react";

export default function FamiliesPage() {
  const { user } = useUser();
  const router = useRouter();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showJoinForm, setShowJoinForm] = useState(false);
  const [newFamilyName, setNewFamilyName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Get user's families
  const families = useQuery(
    api.families.getUserFamilies,
    user ? { userId: user.id } : "skip",
  );

  const createFamily = useMutation(api.families.createFamily);
  const joinFamily = useMutation(api.families.joinFamilyWithCode);

  const handleCreateFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newFamilyName.trim()) return;

    try {
      await createFamily({
        name: newFamilyName,
        ownerId: user.id,
      });
      setNewFamilyName("");
      setShowCreateForm(false);
    } catch (error) {
      console.error("Failed to create family:", error);
    }
  };

  const handleJoinFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !inviteCode.trim()) return;

    try {
      await joinFamily({
        inviteCode: inviteCode.toUpperCase(),
        userId: user.id,
      });
      setInviteCode("");
      setShowJoinForm(false);

      // Show success message and navigation options
      alert(
        "Successfully joined family! You can now access shared grocery lists and inventory.",
      );

      // Navigate to grocery lists to see shared content
      router.push("/grocery-lists");
    } catch (error) {
      console.error("Failed to join family:", error);
      alert("Invalid invite code or already a member");
    }
  };

  const copyInviteCode = async (code: string) => {
    await navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  if (!user) {
    return (
      <div className="p-6 text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">
          Please sign in to manage families
        </h1>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Family Sharing
          </h1>
          <p className="text-gray-600">
            Share grocery lists and inventory with your family
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowJoinForm(true)}
            className="bg-green-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-green-700 transition-colors"
          >
            <UserPlus size={20} />
            Join Family
          </button>
          <button
            onClick={() => setShowCreateForm(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors"
          >
            <Plus size={20} />
            Create Family
          </button>
        </div>
      </div>

      {/* Create Family Form */}
      {showCreateForm && (
        <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-4">Create New Family</h3>
          <form onSubmit={handleCreateFamily} className="flex gap-3">
            <input
              type="text"
              value={newFamilyName}
              onChange={(e) => setNewFamilyName(e.target.value)}
              placeholder="Enter family name..."
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
            />
            <button
              type="submit"
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => {
                setShowCreateForm(false);
                setNewFamilyName("");
              }}
              className="bg-gray-500 text-white px-6 py-2 rounded-lg hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
          </form>
        </div>
      )}

      {/* Join Family Form */}
      {showJoinForm && (
        <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-4">
            Join Family with Invite Code
          </h3>
          <form onSubmit={handleJoinFamily} className="flex gap-3">
            <input
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="Enter invite code..."
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 uppercase"
              maxLength={6}
              autoFocus
            />
            <button
              type="submit"
              className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors"
            >
              Join
            </button>
            <button
              type="button"
              onClick={() => {
                setShowJoinForm(false);
                setInviteCode("");
              }}
              className="bg-gray-500 text-white px-6 py-2 rounded-lg hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
          </form>
        </div>
      )}

      {/* Families Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {families?.map((family) => (
          <FamilyCard
            key={family._id}
            family={family}
            onCopyInviteCode={copyInviteCode}
            copiedCode={copiedCode}
          />
        ))}

        {/* Empty State */}
        {families?.length === 0 && (
          <div className="col-span-full text-center py-12">
            <Users size={48} className="mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              No families yet
            </h3>
            <p className="text-gray-600 mb-6">
              Create a family or join one with an invite code
            </p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setShowCreateForm(true)}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Create Family
              </button>
              <button
                onClick={() => setShowJoinForm(true)}
                className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors"
              >
                Join Family
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface FamilyCardProps {
  family: {
    _id: string;
    name: string;
    description?: string;
    ownerId: string;
    inviteCode: string;
    userRole: string;
    userPermissions: any;
    createdAt: number;
  };
  onCopyInviteCode: (code: string) => void;
  copiedCode: string | null;
}

function FamilyCard({ family, onCopyInviteCode, copiedCode }: FamilyCardProps) {
  const router = useRouter();
  const isOwner = family.userRole === "owner";
  const isAdmin = family.userRole === "admin";
  const isCopied = copiedCode === family.inviteCode;

  const navigateToGroceryLists = () => {
    router.push("/grocery-lists");
  };

  const navigateToInventory = () => {
    router.push("/inventory");
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "owner":
        return <Crown size={16} className="text-yellow-500" />;
      case "admin":
        return <Shield size={16} className="text-blue-500" />;
      default:
        return <UserIcon size={16} className="text-gray-500" />;
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case "owner":
        return "Owner";
      case "admin":
        return "Admin";
      default:
        return "Member";
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">
            {family.name}
          </h3>
          {family.description && (
            <p className="text-sm text-gray-600">{family.description}</p>
          )}
        </div>
        <div className="flex items-center gap-1 text-sm">
          {getRoleIcon(family.userRole)}
          <span className="text-gray-600">{getRoleLabel(family.userRole)}</span>
        </div>
      </div>

      {/* Invite Code */}
      <div className="mb-4 p-3 bg-gray-50 rounded-lg">
        <div className="flex justify-between items-center">
          <div>
            <p className="text-xs text-gray-500 mb-1">Invite Code</p>
            <p className="font-mono text-lg font-bold text-gray-900">
              {family.inviteCode}
            </p>
          </div>
          <button
            onClick={() => onCopyInviteCode(family.inviteCode)}
            className={`p-2 rounded-lg transition-colors ${
              isCopied
                ? "bg-green-100 text-green-600"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {isCopied ? <Check size={16} /> : <Copy size={16} />}
          </button>
        </div>
      </div>

      {/* Family Stats */}
      <div className="text-sm text-gray-500 mb-4">
        <p>Created {new Date(family.createdAt).toLocaleDateString()}</p>
      </div>

      {/* Quick Access Buttons */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        <button
          onClick={navigateToGroceryLists}
          className="bg-blue-50 text-blue-700 px-3 py-2 rounded-lg hover:bg-blue-100 transition-colors flex items-center justify-center gap-2 text-sm"
        >
          <ShoppingCart size={16} />
          Grocery Lists
        </button>
        <button
          onClick={navigateToInventory}
          className="bg-green-50 text-green-700 px-3 py-2 rounded-lg hover:bg-green-100 transition-colors flex items-center justify-center gap-2 text-sm"
        >
          <Package size={16} />
          Inventory
        </button>
      </div>

      {/* Actions */}
      {(isOwner || isAdmin) && (
        <div className="flex gap-2">
          <button className="flex-1 bg-gray-100 text-gray-700 px-3 py-2 rounded-lg hover:bg-gray-200 transition-colors flex items-center justify-center gap-2">
            <Settings size={16} />
            Settings
          </button>
        </div>
      )}
    </div>
  );
}
