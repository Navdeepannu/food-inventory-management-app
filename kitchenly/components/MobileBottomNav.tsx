"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";

const navItems = [
  {
    href: "/grocery-lists",
    label: "Lists",
    icon: "🛒",
    activeIcon: "🛒",
  },
  {
    href: "/inventory",
    label: "Inventory",
    icon: "📦",
    activeIcon: "📦",
  },
  {
    href: "/recipes",
    label: "Recipes",
    icon: "👨‍🍳",
    activeIcon: "👨‍🍳",
  },
  {
    href: "/families",
    label: "Family",
    icon: "👨‍👩‍👧‍👦",
    activeIcon: "👨‍👩‍👧‍👦",
  },
];

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { user } = useUser();

  if (!user) return null;

  // Hide on specific pages
  if (pathname === "/" || pathname.includes("/sign-")) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-2 py-1 z-40 md:hidden safe-area-inset-bottom">
      <div className="flex items-center justify-around max-w-md mx-auto">
        {navItems.map((item) => {
          const isActive = pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center min-w-[60px] py-2 px-3 rounded-lg transition-all duration-200 ${
                isActive
                  ? "bg-blue-50 text-blue-600"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-50 active:bg-gray-100"
              }`}
            >
              <span
                className={`text-xl mb-1 transition-transform duration-200 ${
                  isActive ? "scale-110" : "scale-100"
                }`}
              >
                {isActive ? item.activeIcon : item.icon}
              </span>
              <span
                className={`text-xs font-medium ${
                  isActive ? "text-blue-600" : "text-gray-600"
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
