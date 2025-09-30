"use client";

import { useState, useRef, TouchEvent, ReactNode } from "react";

interface SwipeableCardProps {
  children: ReactNode;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  leftAction?: ReactNode;
  rightAction?: ReactNode;
  threshold?: number;
  className?: string;
}

export default function SwipeableCard({
  children,
  onSwipeLeft,
  onSwipeRight,
  leftAction,
  rightAction,
  threshold = 100,
  className = "",
}: SwipeableCardProps) {
  const [isSwipeActive, setIsSwipeActive] = useState(false);
  const [swipeDistance, setSwipeDistance] = useState(0);
  const [direction, setDirection] = useState<"left" | "right" | null>(null);
  const startX = useRef(0);
  const currentX = useRef(0);

  const handleTouchStart = (e: TouchEvent) => {
    startX.current = e.touches[0].clientX;
    setIsSwipeActive(true);
  };

  const handleTouchMove = (e: TouchEvent) => {
    if (!isSwipeActive) return;

    currentX.current = e.touches[0].clientX;
    const distance = currentX.current - startX.current;

    // Only allow horizontal swipes
    if (Math.abs(distance) > 10) {
      setSwipeDistance(distance);
      setDirection(distance > 0 ? "right" : "left");
    }
  };

  const handleTouchEnd = () => {
    if (!isSwipeActive) return;

    setIsSwipeActive(false);

    if (Math.abs(swipeDistance) > threshold) {
      if (direction === "left" && onSwipeLeft) {
        onSwipeLeft();
      } else if (direction === "right" && onSwipeRight) {
        onSwipeRight();
      }
    }

    // Reset state
    setSwipeDistance(0);
    setDirection(null);
  };

  const getTransform = () => {
    if (!isSwipeActive || Math.abs(swipeDistance) < 10)
      return "translateX(0px)";

    // Limit swipe distance for better UX
    const limitedDistance =
      Math.sign(swipeDistance) * Math.min(Math.abs(swipeDistance), 150);
    return `translateX(${limitedDistance}px)`;
  };

  const showLeftAction = direction === "right" && Math.abs(swipeDistance) > 30;
  const showRightAction = direction === "left" && Math.abs(swipeDistance) > 30;

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Left action */}
      {leftAction && (
        <div
          className={`absolute left-0 top-0 h-full flex items-center justify-start pl-4 bg-green-500 text-white transition-opacity duration-200 ${
            showLeftAction ? "opacity-100" : "opacity-0"
          }`}
          style={{ width: Math.max(0, swipeDistance) }}
        >
          {leftAction}
        </div>
      )}

      {/* Right action */}
      {rightAction && (
        <div
          className={`absolute right-0 top-0 h-full flex items-center justify-end pr-4 bg-red-500 text-white transition-opacity duration-200 ${
            showRightAction ? "opacity-100" : "opacity-0"
          }`}
          style={{ width: Math.max(0, Math.abs(swipeDistance)) }}
        >
          {rightAction}
        </div>
      )}

      {/* Main content */}
      <div
        className="transition-transform duration-200 ease-out touch-pan-y"
        style={{
          transform: getTransform(),
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {children}
      </div>
    </div>
  );
}
