import React from "react";
import { Fish, Shell } from "lucide-react";
import type { SeafoodTypeId } from "@/data/freshscan_taxonomy";

interface IconProps {
  className?: string;
  strokeWidth?: number;
}

/**
 * Sky-Blue FreshScan emblem with subtle precision glow
 */
export function FreshScanSeal({ className = "size-9" }: { className?: string }) {
  return (
    <div
      className={`rounded-xl bg-gradient-to-br from-sky-500 via-sky-600 to-blue-700 dark:from-sky-400 dark:via-sky-600 dark:to-slate-900 p-[1px] shadow-md shadow-sky-500/20 flex items-center justify-center shrink-0 ${className}`}
      aria-hidden="true"
    >
      <div className="size-full rounded-[11px] bg-white dark:bg-[#08101E] flex items-center justify-center">
        <svg viewBox="0 0 36 36" fill="none" className="w-[72%] h-[72%]">
          <circle
            cx="18"
            cy="18"
            r="14"
            className="stroke-sky-400 dark:stroke-sky-400/70"
            strokeWidth="1.25"
            strokeDasharray="4 2"
          />
          <path
            d="M8.5 18.5C11.5 13 17.5 12 22 15C25 17 27.5 15.5 29 14C27.8 19.5 24 23 18.5 23.5C13.5 23.8 10.2 21.2 8.5 18.5Z"
            className="fill-sky-600 dark:fill-sky-400"
          />
          <circle cx="24" cy="17.2" r="1.3" className="fill-white dark:fill-[#050A14]" />
          <path
            d="M12.5 21.5C15.5 24.5 20.5 24.5 24.5 22"
            className="stroke-sky-500 dark:stroke-sky-300"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
}

/**
 * Minimalist vector icon for Shrimp (Penaeidae)
 */
export function ShrimpIcon({ className = "size-4", strokeWidth = 1.75 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M18 8c-2-3.5-7-4.5-11-2-2.5 1.5-3.5 4.5-2.5 7.5 1 3 4 4.5 7 4.5 2.5 0 4.5-1 5.5-2.5" />
      <path d="M18 8l3-2" />
      <path d="M18 9.5l3.5.5" />
      <path d="M11 6.5c.5 2.5.5 4.5 0 6.5" />
      <path d="M8 8c.5 2.2.5 4 0 5.8" />
      <path d="M17 15.5l2 2.5-3 .5" />
      <circle cx="15.5" cy="9" r="0.7" fill="currentColor" stroke="none" />
    </svg>
  );
}

/**
 * Minimalist vector icon for Squid (Cephalopod)
 */
export function SquidIcon({ className = "size-4", strokeWidth = 1.75 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 3l4.5 5.5c.5.7.5 1.7-.2 2.3L14.5 12v3.5a2.5 2.5 0 0 1-5 0V12L7.7 10.8c-.7-.6-.7-1.6-.2-2.3L12 3z" />
      <path d="M9.5 16.5c-.5 2-1.5 3.5-2.5 4.5" />
      <path d="M11.2 17.5v3.5" />
      <path d="M12.8 17.5v3.5" />
      <path d="M14.5 16.5c.5 2 1.5 3.5 2.5 4.5" />
      <circle cx="10.8" cy="13.5" r="0.6" fill="currentColor" stroke="none" />
      <circle cx="13.2" cy="13.5" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

/**
 * Crisp monochrome line icon for each SeafoodTypeId
 */
export function SeafoodCategoryIcon({
  type,
  className = "size-4",
  strokeWidth = 1.75,
}: {
  type: SeafoodTypeId;
  className?: string;
  strokeWidth?: number;
}) {
  switch (type) {
    case "fish":
      return <Fish className={className} strokeWidth={strokeWidth} />;
    case "shrimp":
      return <ShrimpIcon className={className} strokeWidth={strokeWidth} />;
    case "squid":
      return <SquidIcon className={className} strokeWidth={strokeWidth} />;
    case "shellfish":
      return <Shell className={className} strokeWidth={strokeWidth} />;
  }
}
