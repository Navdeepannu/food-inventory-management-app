"use client";

import { useState, useEffect } from "react";

interface PullToRefreshProps {
  onRefreshAction: () => Promise<void>;
  children: React.ReactNode;
  threshold?: number;
}

export default function PullToRefresh({
  onRefreshAction,
  children,
  threshold = 80,
}: PullToRefreshProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [startY, setStartY] = useState(0);
  const [isPulling, setIsPulling] = useState(false);

  useEffect(() => {
    let touchStartY = 0;
    let touchCurrentY = 0;

    const handleTouchStart = (e: TouchEvent) => {
      // Only start pull-to-refresh if at top of page
      if (window.scrollY === 0) {
        touchStartY = e.touches[0].clientY;
        setStartY(touchStartY);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (window.scrollY > 0 || isRefreshing) return;

      touchCurrentY = e.touches[0].clientY;
      const diff = touchCurrentY - touchStartY;

      if (diff > 0 && window.scrollY === 0) {
        e.preventDefault();
        setIsPulling(true);
        setPullDistance(Math.min(diff, threshold * 1.5));
      }
    };

    const handleTouchEnd = async () => {
      if (isPulling && pullDistance >= threshold && !isRefreshing) {
        setIsRefreshing(true);
        try {
          await onRefreshAction();
        } finally {
          setIsRefreshing(false);
        }
      }
      setIsPulling(false);
      setPullDistance(0);
    };

    document.addEventListener("touchstart", handleTouchStart, {
      passive: false,
    });
    document.addEventListener("touchmove", handleTouchMove, { passive: false });
    document.addEventListener("touchend", handleTouchEnd, { passive: false });

    return () => {
      document.removeEventListener("touchstart", handleTouchStart);
      document.removeEventListener("touchmove", handleTouchMove);
      document.removeEventListener("touchend", handleTouchEnd);
    };
  }, [isPulling, pullDistance, threshold, isRefreshing, onRefreshAction]);

  const getRefreshIndicatorTransform = () => {
    if (isRefreshing) return "translateY(60px)";
    if (isPulling) return `translateY(${Math.min(pullDistance, 60)}px)`;
    return "translateY(-40px)";
  };

  const getContentTransform = () => {
    if (isRefreshing) return "translateY(60px)";
    if (isPulling) return `translateY(${pullDistance}px)`;
    return "translateY(0px)";
  };

  return (
    <div className="relative">
      {/* Pull to refresh indicator */}
      <div
        className="fixed top-0 left-1/2 transform -translate-x-1/2 z-50 transition-transform duration-200 ease-out"
        style={{ transform: getRefreshIndicatorTransform() }}
      >
        <div className="bg-white rounded-full p-3 shadow-lg border">
          {isRefreshing ? (
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
          ) : (
            <div
              className="transition-transform duration-200"
              style={{
                transform: `rotate(${Math.min((pullDistance / threshold) * 180, 180)}deg)`,
              }}
            >
              <svg
                className="h-6 w-6 text-blue-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            </div>
          )}
        </div>
      </div>

      {/* Main content */}
      <div
        className="transition-transform duration-200 ease-out"
        style={{ transform: getContentTransform() }}
      >
        {children}
      </div>
    </div>
  );
}
