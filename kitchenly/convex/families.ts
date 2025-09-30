import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Helper function to generate unique invite codes
function generateInviteCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// Create a new family
export const createFamily = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    ownerId: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const inviteCode = generateInviteCode();

    // Create the family
    const familyId = await ctx.db.insert("families", {
      name: args.name,
      description: args.description,
      ownerId: args.ownerId,
      inviteCode,
      settings: {
        allowMemberAddItems: true,
        allowMemberDeleteItems: false,
        requireApprovalForPurchases: false,
        autoShareNewLists: true,
      },
      createdAt: now,
      updatedAt: now,
    });

    // Add the owner as the first family member
    await ctx.db.insert("familyMembers", {
      familyId,
      userId: args.ownerId,
      role: "owner",
      joinedAt: now,
      lastActive: now,
      permissions: {
        canEditLists: true,
        canAddItems: true,
        canDeleteItems: true,
        canInviteMembers: true,
        canManageSettings: true,
      },
    });

    // Log activity
    await ctx.db.insert("activityFeed", {
      familyId,
      userId: args.ownerId,
      action: "created_family",
      entityType: "family",
      entityId: familyId,
      entityName: args.name,
      createdAt: now,
    });

    return familyId;
  },
});

// Get user's families
export const getUserFamilies = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const familyMemberships = await ctx.db
      .query("familyMembers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    const families = [];
    for (const membership of familyMemberships) {
      const family = await ctx.db.get(membership.familyId);
      if (family) {
        families.push({
          ...family,
          userRole: membership.role,
          userPermissions: membership.permissions,
        });
      }
    }

    return families;
  },
});

// Get family details with members
export const getFamilyWithMembers = query({
  args: { familyId: v.id("families") },
  handler: async (ctx, args) => {
    const family = await ctx.db.get(args.familyId);
    if (!family) return null;

    const members = await ctx.db
      .query("familyMembers")
      .withIndex("by_family", (q) => q.eq("familyId", args.familyId))
      .collect();

    return {
      ...family,
      members,
    };
  },
});

// Join family with invite code
export const joinFamilyWithCode = mutation({
  args: {
    inviteCode: v.string(),
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    // Find family by invite code
    const family = await ctx.db
      .query("families")
      .withIndex("by_invite_code", (q) => q.eq("inviteCode", args.inviteCode))
      .first();

    if (!family) {
      throw new Error("Invalid invite code");
    }

    // Check if user is already a member
    const existingMember = await ctx.db
      .query("familyMembers")
      .withIndex("by_family_user", (q) =>
        q.eq("familyId", family._id).eq("userId", args.userId),
      )
      .first();

    if (existingMember) {
      return family._id; // Already a member
    }

    // Add new member
    const now = Date.now();
    await ctx.db.insert("familyMembers", {
      familyId: family._id,
      userId: args.userId,
      role: "member",
      joinedAt: now,
      lastActive: now,
      permissions: {
        canEditLists: false,
        canAddItems: true,
        canDeleteItems: false,
        canInviteMembers: false,
        canManageSettings: false,
      },
    });

    // Log activity
    await ctx.db.insert("activityFeed", {
      familyId: family._id,
      userId: args.userId,
      action: "joined_family",
      entityType: "family",
      entityId: family._id,
      entityName: family.name,
      createdAt: now,
    });

    return family._id;
  },
});

// Update family settings
export const updateFamilySettings = mutation({
  args: {
    familyId: v.id("families"),
    userId: v.string(),
    settings: v.object({
      allowMemberAddItems: v.boolean(),
      allowMemberDeleteItems: v.boolean(),
      requireApprovalForPurchases: v.boolean(),
      autoShareNewLists: v.boolean(),
    }),
  },
  handler: async (ctx, args) => {
    // Check if user has permission
    const member = await ctx.db
      .query("familyMembers")
      .withIndex("by_family_user", (q) =>
        q.eq("familyId", args.familyId).eq("userId", args.userId),
      )
      .first();

    if (!member || !member.permissions.canManageSettings) {
      throw new Error("Insufficient permissions");
    }

    await ctx.db.patch(args.familyId, {
      settings: args.settings,
      updatedAt: Date.now(),
    });
  },
});

// Get family activity feed
export const getFamilyActivity = query({
  args: {
    familyId: v.id("families"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 50;

    return await ctx.db
      .query("activityFeed")
      .withIndex("by_family", (q) => q.eq("familyId", args.familyId))
      .order("desc")
      .take(limit);
  },
});
