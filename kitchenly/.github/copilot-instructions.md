# Kitchenly - Food Inventory Management App

## Architecture Overview

This is a **Next.js 15 App Router** food inventory management application with real-time capabilities:

- **Next.js 15** with App Router and TypeScript
- **Convex** - Real-time database and backend functions
- **Clerk** - Authentication and user management
- **Tailwind CSS** - Styling with shadcn/ui components
- **React 19** - Latest React features

## Key Integration Patterns

### Authentication Flow (Clerk + Convex)

- **ClerkProvider** wraps the entire app in `layout.tsx`
- **ConvexProviderWithClerk** integrates Convex with Clerk auth
- **JWT Template**: Clerk must have a "convex" JWT template configured
- **Environment variables**: `CLERK_JWT_ISSUER_DOMAIN` must match your Clerk instance

### Real-time Data (Convex)

- **Backend functions**: Define in `convex/` directory
- **Database queries**: Use Convex queries/mutations in React components
- **Schema**: Define data models in `convex/schema.ts`
- **Auth integration**: Use `convex/auth.config.ts` for Clerk integration

### Development Workflow

```bash
# Start Convex backend
npx convex dev

# Start Next.js (separate terminal)
npm run dev
```

## File Structure Conventions

```
app/                 # Next.js App Router pages
components/          # React components
convex/             # Backend functions and schema
├── auth.config.ts  # Authentication configuration
├── schema.ts       # Database schema
└── myFunctions.ts  # Custom backend functions
middleware.ts       # Next.js middleware for auth
```

## Critical Configuration

### Required Environment Variables

```bash
# Convex
CONVEX_DEPLOYMENT=dev:your-deployment
NEXT_PUBLIC_CONVEX_URL=https://your-deployment.convex.cloud

# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
CLERK_JWT_ISSUER_DOMAIN=https://your-domain.clerk.accounts.dev
```

### Clerk JWT Template Setup

1. Create JWT template named "convex" in Clerk Dashboard
2. Set applicationID to "convex" in auth.config.ts
3. Configure issuer domain to match your Clerk instance

## Food Inventory Context

This app manages food inventory with features like:

- Item tracking with expiration dates
- Real-time updates across users
- User authentication for personal/shared inventories
- Potentially barcode scanning and nutrition data

When building features:

- Use Convex queries for real-time data fetching
- Leverage Clerk for user-specific inventory management
- Follow the established component patterns with proper TypeScript typing
- Utilize the real-time nature for collaborative inventory management
