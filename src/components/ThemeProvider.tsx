import React, { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";
import { ThemeContext, useTheme, type ThemeMode } from "@/hooks/use-theme";

const STORAGE_KEY = "freshscan-theme";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("light");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as ThemeMode | null;
      const initial: ThemeMode = saved === "dark" ? "dark" : "light";
      setThemeState(initial);
      document.documentElement.classList.toggle("dark", initial === "dark");
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, []);

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", mode === "dark");
    }
  };

  const toggleTheme = () => {
    setTheme(theme === "light" ? "dark" : "light");
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

/**
 * Sleek Sky-White / Sky-Black Mode Switcher Button
 */
export function ThemeToggleButton({ className = "" }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "สลับเป็นธีมสีฟ้าขาว" : "สลับเป็นธีมสีฟ้าดำ"}
      title={isDark ? "สลับเป็นธีมสีฟ้าขาว (สว่าง)" : "สลับเป็นธีมสีฟ้าดำ (มืด)"}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-all duration-200 bg-white hover:bg-sky-50 border-sky-200 text-[#0B1F3A] dark:bg-[#0B1322] dark:hover:bg-[#101F36] dark:border-sky-500/30 dark:text-sky-200 ${className}`}
    >
      {isDark ? (
        <>
          <Sun className="size-3.5 text-sky-400" strokeWidth={2} />
          <span className="hidden sm:inline">ฟ้าขาว</span>
        </>
      ) : (
        <>
          <Moon className="size-3.5 text-sky-600" strokeWidth={2} />
          <span className="hidden sm:inline">ฟ้าดำ</span>
        </>
      )}
    </button>
  );
}
