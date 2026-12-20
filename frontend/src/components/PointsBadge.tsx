// src/components/PointsBadge.tsx — Claymorphism Points Pill (Zustand)

import { useUIStore } from "@/lib/store/useUIStore";

export default function PointsBadge({ value }: { value?: number } = {}) {
  const totalPoints = useUIStore((state) => state.totalPoints);
  const displayPoints = typeof value === "number" ? value : totalPoints;
  return (
    <div className="flex items-center gap-1.5 bg-amber-300 text-amber-950 px-3.5 py-1.5 clay-pill border-2 border-amber-500">
      <svg
        className="w-4 h-4 text-amber-800 shrink-0"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
      </svg>
      <span className="font-display text-lg font-bold leading-none">{displayPoints}</span>
      <span className="text-xs font-extrabold text-amber-900 leading-none">Poin</span>
    </div>
  );
}
