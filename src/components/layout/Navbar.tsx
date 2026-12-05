import { Link } from "@tanstack/react-router";
import { Camera, Home, BookOpen, Database } from "lucide-react";
import { FreshScanSeal } from "@/components/FreshScanIcons";
import { ThemeToggleButton } from "@/components/ThemeProvider";

export interface NavbarProps {
  activeRoute?: "/" | "/analyze" | "/species" | "/dataset";
  rightSlot?: React.ReactNode;
}

const navLinks = [
  { to: "/" as const, label: "หน้าหลัก", icon: Home },
  { to: "/analyze" as const, label: "ห้องสแกน AI", icon: Camera },
  { to: "/species" as const, label: "สายพันธุ์", icon: BookOpen },
  { to: "/dataset" as const, label: "ฐานข้อมูล", icon: Database },
];

export function Navbar({ activeRoute, rightSlot }: NavbarProps) {
  return (
    <header className="no-print shrink-0 bg-white/85 dark:bg-[#08101E]/90 backdrop-blur-md border-b border-sky-100 dark:border-sky-500/20 px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3 transition-colors">
      {/* Brand Identity */}
      <Link to="/" className="flex items-center gap-2.5 min-w-0 group">
        <FreshScanSeal className="size-9 transition-transform duration-200 group-hover:scale-105" />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-display font-bold text-base sm:text-lg tracking-tight text-[#0B1F3A] dark:text-white leading-none">
              FRESH<span className="text-sky-600 dark:text-sky-400">SCAN</span>
            </span>
            <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold tracking-wider uppercase bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30 leading-none">
              AI
            </span>
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate leading-tight mt-0.5">
            เช็กความสดอาหารทะเล · QIM
          </p>
        </div>
      </Link>

      {/* Desktop Tab Nav */}
      <nav className="hidden md:flex items-center gap-1 bg-sky-50/80 dark:bg-[#0D182C] p-1 rounded-xl border border-sky-100 dark:border-sky-500/20">
        {navLinks.map((item) => {
          const Icon = item.icon;
          const isActive = activeRoute === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all duration-150 ${
                isActive
                  ? "bg-gradient-to-r from-sky-600 to-sky-500 text-white shadow-sm shadow-sky-500/30"
                  : "text-slate-600 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-300 hover:bg-white dark:hover:bg-sky-950/50"
              }`}
            >
              <Icon className="size-3.5" strokeWidth={1.85} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Right Actions + Light/Dark Theme Switch */}
      <div className="flex items-center gap-2 shrink-0">
        <ThemeToggleButton />
        {rightSlot}
        <Link
          to="/analyze"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-sky-600 to-sky-500 hover:from-sky-500 hover:to-sky-400 shadow-sm shadow-sky-500/25 transition-all"
        >
          <Camera className="size-3.5" strokeWidth={2} />
          <span>สแกนเลย</span>
        </Link>
      </div>
    </header>
  );
}

/**
 * Mobile Static Bottom Navigation Bar (Dual Theme Sky-White / Sky-Black)
 */
export function MobileBottomNav({
  activeRoute,
}: {
  activeRoute: "/" | "/analyze" | "/species" | "/dataset";
}) {
  return (
    <nav className="no-print md:hidden shrink-0 bg-white/95 dark:bg-[#08101E]/95 backdrop-blur-md border-t border-sky-100 dark:border-sky-500/20 px-2 py-1.5 grid grid-cols-4 gap-1">
      {navLinks.map((item) => {
        const Icon = item.icon;
        const isActive = activeRoute === item.to;
        return (
          <Link
            key={item.to}
            to={item.to}
            className={`py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
              isActive
                ? "bg-gradient-to-r from-sky-600 to-sky-500 text-white shadow-sm shadow-sky-500/25"
                : "text-slate-600 dark:text-slate-400 hover:text-sky-700 dark:hover:text-sky-300"
            }`}
          >
            <Icon className="size-4" strokeWidth={1.85} />
            <span className="truncate max-w-full">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
