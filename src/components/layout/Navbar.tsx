import { Link } from "@tanstack/react-router";
import { Camera, Home, BookOpen, Database, Scale } from "lucide-react";
import { FreshScanSeal } from "@/components/FreshScanIcons";

export interface NavbarProps {
  activeRoute?: "/" | "/analyze" | "/species" | "/dataset";
  rightSlot?: React.ReactNode;
}

const navLinks = [
  { to: "/" as const, label: "หน้าหลัก", icon: Home },
  { to: "/analyze" as const, label: "ตรวจวัดความสด", icon: Camera },
  { to: "/species" as const, label: "คู่มือสายพันธุ์", icon: BookOpen },
  { to: "/dataset" as const, label: "ฐานข้อมูลมาตรฐาน", icon: Database },
];

export function Navbar({ activeRoute, rightSlot }: NavbarProps) {
  return (
    <header className="no-print shrink-0 bg-white border-b border-slate-200 px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
      {/* Official Brand Identity */}
      <Link to="/" className="flex items-center gap-2.5 min-w-0">
        <FreshScanSeal className="size-9" />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-display font-bold text-base sm:text-lg tracking-tight text-[#0C1E35] leading-none">
              FRESH<span className="text-[#9E7E43]">SCAN</span>
            </span>
            <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold tracking-wider uppercase bg-[#0C1E35] text-white leading-none">
              QIM
            </span>
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-500 truncate leading-tight mt-0.5">
            ระบบตรวจประเมินมาตรฐานความสดอาหารทะเล
          </p>
        </div>
      </Link>

      {/* Desktop Formal Tab Navigation */}
      <nav className="hidden md:flex items-center gap-1 bg-[#F7F8FA] p-1 rounded-lg border border-slate-200">
        {navLinks.map((item) => {
          const Icon = item.icon;
          const isActive = activeRoute === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors ${
                isActive
                  ? "bg-[#0C1E35] text-white"
                  : "text-slate-600 hover:text-[#0C1E35] hover:bg-white"
              }`}
            >
              <Icon className="size-3.5" strokeWidth={1.75} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Right Status / Action */}
      <div className="flex items-center gap-2 shrink-0">
        {rightSlot ?? (
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 bg-[#F7F8FA] text-[11px] font-medium text-slate-600">
            <Scale className="size-3.5 text-[#9E7E43]" strokeWidth={1.75} />
            <span>TAS 7001–7004</span>
          </div>
        )}
        <Link
          to="/analyze"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg text-xs font-semibold text-white bg-[#0C1E35] hover:bg-[#163154] transition-colors"
        >
          <Camera className="size-3.5" strokeWidth={1.75} />
          <span>สแกนตรวจสด</span>
        </Link>
      </div>
    </header>
  );
}

/**
 * Mobile Static Bottom Navigation Bar (no floating/motion, fixed inside 100dvh flex shell)
 */
export function MobileBottomNav({
  activeRoute,
}: {
  activeRoute: "/" | "/analyze" | "/species" | "/dataset";
}) {
  return (
    <nav className="no-print md:hidden shrink-0 bg-white border-t border-slate-200 px-2 py-1.5 grid grid-cols-4 gap-1">
      {navLinks.map((item) => {
        const Icon = item.icon;
        const isActive = activeRoute === item.to;
        return (
          <Link
            key={item.to}
            to={item.to}
            className={`py-1.5 px-1 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
              isActive
                ? "bg-[#0C1E35] text-white"
                : "text-slate-600 hover:text-[#0C1E35] hover:bg-slate-50"
            }`}
          >
            <Icon className="size-4" strokeWidth={1.75} />
            <span className="truncate max-w-full">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
