"use client";

import { ReactNode } from "react";

interface FloatingActionButtonProps {
  children: ReactNode;
  onClickAction: () => void;
  className?: string;
  position?: "bottom-right" | "bottom-left" | "bottom-center";
}

export default function FloatingActionButton({
  children,
  onClickAction,
  className = "",
  position = "bottom-right",
}: FloatingActionButtonProps) {
  const positionClasses = {
    "bottom-right": "bottom-20 right-6 md:bottom-8 md:right-8",
    "bottom-left": "bottom-20 left-6 md:bottom-8 md:left-8",
    "bottom-center":
      "bottom-20 left-1/2 transform -translate-x-1/2 md:bottom-8",
  };

  return (
    <button
      onClick={onClickAction}
      className={`fixed ${positionClasses[position]} w-14 h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center z-50 tap-target ${className}`}
      style={{
        boxShadow: "0 4px 14px 0 rgba(37, 99, 235, 0.4)",
      }}
    >
      {children}
    </button>
  );
}
